"""Order processing with atomic inventory updates and idempotency."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from psycopg2.extras import RealDictCursor

from app.core.config import get_settings
from app.core.database import one, rows, table, transaction
from app.core.errors import (
    ConflictError,
    NotFoundError,
    OutOfStockError,
    PrescriptionRequiredError,
    ValidationError,
    not_found,
)
from app.models.enums import (
    METHOD_COD,
    METHOD_ONLINE,
    METHOD_UPI,
    ORDER_CANCELLED,
    ORDER_PENDING,
    ORDER_STATUSES,
    PAYMENT_PAID,
    PAYMENT_PENDING,
    PAYMENT_PENDING_VERIFICATION,
    RX_RESTRICTED,
    SALE_ACTIVE,
    SALE_RESTRICTED,
)
from app.schemas.order import OrderCreateRequest
from app.utils.ids import cart_signature, idempotency_key, order_number, upi_reference

PRODUCT_COLUMNS = (
    "id, slug, product_name, brand_name, generic_name, strength, pack_size, "
    "price, mrp, stock_quantity, requires_prescription, rx_status, sale_status, "
    "product_image"
)

ORDER_SELECT = (
    "SELECT o.*, to_jsonb(a.*) AS address, "
    "p.full_name AS full_name, p.email AS email, p.phone AS phone, "
    "(SELECT json_agg(oi.*) FROM order_items oi WHERE oi.order_id = o.id) AS items, "
    "(SELECT json_agg(pay.*) FROM payments pay WHERE pay.order_id = o.id) AS payments "
    "FROM public.orders o "
    "LEFT JOIN public.addresses a ON a.id = o.address_id "
    "LEFT JOIN public.profiles p ON p.id = o.user_id "
)


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _to_float(value: Any) -> float:
    return float(value or 0)


def _embedded(row: dict[str, Any], key: str) -> dict[str, Any]:
    value = row.get(key)
    if isinstance(value, list):
        return value[0] if value else {}
    return value if isinstance(value, dict) else {}


def frontend_order(row: dict[str, Any]) -> dict[str, Any]:
    """Map a DB order to the exact shape used by orders/confirmation pages."""
    items = row.get("items") or []
    address = _embedded(row, "address") or _embedded(row, "addresses")
    profile = _embedded(row, "profile") or _embedded(row, "profiles")
    name = row.get("full_name") or address.get("full_name") or profile.get("full_name") or ""
    return {
        "orderId": row.get("order_number"),
        "dbId": str(row.get("id")),
        "createdAt": row.get("created_at"),
        "customer": {
            "name": name,
            "email": row.get("email") or profile.get("email") or "",
            "phone": row.get("phone") or address.get("phone") or profile.get("phone") or "",
        },
        "address": {
            "street": address.get("address_line_1") or "",
            "city": address.get("city") or "",
            "state": address.get("state") or "",
            "postal": address.get("postal_code") or "",
            "notes": row.get("notes") or "",
        },
        "items": [
            {
                "id": item.get("product_id"),
                "name": item.get("product_name"),
                "brandName": item.get("brand_name") or "",
                "strength": item.get("strength") or "",
                "packSize": item.get("pack_size") or "",
                "image": item.get("product_image") or "assets/images/cat-tablets.svg",
                "qty": int(item.get("quantity") or 0),
                "price": _to_float(item.get("unit_price")),
                "prescriptionRequired": bool(item.get("prescription_required")),
            }
            for item in items
        ],
        "subtotal": _to_float(row.get("subtotal")),
        "delivery": _to_float(row.get("delivery_charge")),
        "discountAmount": _to_float(row.get("discount_amount")),
        "totalAmount": _to_float(row.get("total_amount")),
        "hasRxItems": any(bool(item.get("prescription_required")) for item in items),
        "paymentMethod": row.get("payment_method"),
        "paymentStatus": row.get("payment_status"),
        "paymentNote": (row.get("payments") or [{}])[0].get("upi_reference_id")
        or f"{row.get('payment_method')} — awaiting verification"
        if row.get("payments") else "Payment pending",
        "status": row.get("order_status"),
        "prescriptionStatus": row.get("prescription_status"),
    }


def _fetch_order(cursor: RealDictCursor, *, order_id: str | None = None, key: str | None = None, user_id: str | None = None):
    clause = "o.id = %s" if order_id else "o.idempotency_key = %s"
    params: list[Any] = [order_id if order_id else key]
    if user_id:
        clause += " AND o.user_id = %s"
        params.append(user_id)
    cursor.execute(ORDER_SELECT + f"WHERE {clause} LIMIT 1", params)
    return cursor.fetchone()


def _resolve_address(cursor: RealDictCursor, user_id: str, request: OrderCreateRequest, profile: dict[str, Any]) -> str:
    if request.address_id:
        cursor.execute(
            "SELECT id FROM addresses WHERE id = %s AND user_id = %s",
            (request.address_id, user_id),
        )
        row = cursor.fetchone()
        if not row:
            raise NotFoundError("The selected delivery address was not found.")
        return str(row["id"])

    provided = request.delivery_address or {}
    line_1 = provided.get("address_line_1") or provided.get("street")
    city = provided.get("city")
    state = provided.get("state")
    postal = provided.get("postal_code") or provided.get("postal")
    if not all([line_1, city, state, postal]):
        raise ValidationError("A complete delivery address is required.")

    full_name = provided.get("full_name") or provided.get("fullName") or profile.get("full_name") or ""
    phone = provided.get("phone") or profile.get("phone") or ""
    cursor.execute(
        """
        INSERT INTO addresses
            (user_id, full_name, phone, address_line_1, address_line_2, city, state,
             postal_code, address_type, is_default, created_at)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        RETURNING id
        """,
        (
            user_id,
            full_name,
            phone,
            line_1,
            provided.get("address_line_2") or provided.get("notes"),
            city,
            state,
            postal,
            provided.get("address_type") or "Home",
            False,
            datetime.now(timezone.utc),
        ),
    )
    return str(cursor.fetchone()["id"])


def create_order(user: Any, request: OrderCreateRequest) -> dict[str, Any]:
    """Create an order atomically: locks stock, prices server-side, writes items."""
    settings = get_settings()
    identifiers = [item.product_id for item in request.items]
    signature = cart_signature(
        [{"product_id": item.product_id, "quantity": item.quantity} for item in request.items]
    )
    key = idempotency_key(user.id, request.idempotency_key, signature)

    with transaction() as cursor:
        # Idempotency: a retry with the same key and the same cart returns the
        # original order instead of creating a duplicate.
        existing = _fetch_order(cursor, key=key, user_id=user.id)
        if existing:
            result = frontend_order(existing)
            result["duplicateRequest"] = True
            return result

        cursor.execute(
            f"SELECT {PRODUCT_COLUMNS} FROM products "
            "WHERE id::text = ANY(%s) OR slug = ANY(%s) FOR UPDATE OF products",
            (identifiers, identifiers),
        )
        product_rows = cursor.fetchall()
        by_key: dict[str, dict[str, Any]] = {}
        for product in product_rows:
            by_key[str(product["id"])] = product
            by_key[str(product["slug"])] = product

        missing = [identifier for identifier in identifiers if identifier not in by_key]
        if missing:
            raise NotFoundError(f"Product not found: {missing[0]}")

        requires_rx = False
        subtotal = 0.0
        order_items: list[dict[str, Any]] = []
        for requested in request.items:
            product = by_key[requested.product_id]
            status = product.get("sale_status")
            if status == SALE_RESTRICTED or product.get("rx_status") == RX_RESTRICTED:
                raise ConflictError(
                    f"{product['product_name']} is a restricted medicine and cannot be ordered online."
                )
            if status != SALE_ACTIVE:
                raise ConflictError(f"{product['product_name']} is not available for sale.")
            available = int(product.get("stock_quantity") or 0)
            if available < requested.quantity:
                raise OutOfStockError(
                    f"{product['product_name']} has only {available} unit(s) in stock."
                )

            prescription_required = bool(product.get("requires_prescription")) or product.get("rx_status") != "OTC"
            requires_rx = requires_rx or prescription_required
            unit_price = _to_float(product["price"])
            line_total = round(unit_price * requested.quantity, 2)
            subtotal += line_total
            order_items.append(
                {
                    "product_id": str(product["id"]),
                    "product_name": product["product_name"],
                    "quantity": requested.quantity,
                    "unit_price": unit_price,
                    "total_price": line_total,
                    "prescription_required": prescription_required,
                    "brand_name": product.get("brand_name"),
                    "strength": product.get("strength"),
                    "pack_size": product.get("pack_size"),
                    "product_image": product.get("product_image"),
                }
            )

        prescription_status = "Not Required"
        if requires_rx:
            if request.prescription_id:
                cursor.execute(
                    "SELECT verification_status FROM prescriptions WHERE id = %s AND user_id = %s",
                    (request.prescription_id, user.id),
                )
                selected = cursor.fetchone()
                if not selected:
                    raise NotFoundError("The selected prescription was not found.")
                if selected["verification_status"] != "Approved":
                    raise PrescriptionRequiredError(
                        "The selected prescription has not been approved by a pharmacist."
                    )
            else:
                cursor.execute(
                    "SELECT id FROM prescriptions WHERE user_id = %s "
                    "AND verification_status = 'Approved' LIMIT 1",
                    (user.id,),
                )
                if not cursor.fetchone():
                    raise PrescriptionRequiredError(
                        "Upload a prescription and obtain pharmacist approval before ordering "
                        "prescription-required medicines."
                    )
            prescription_status = "Approved"

        address_id = _resolve_address(cursor, user.id, request, user.profile)
        subtotal = round(subtotal, 2)
        delivery = 0.0 if subtotal >= settings.free_delivery_threshold else settings.delivery_charge
        total = round(subtotal + delivery, 2)
        number = order_number(user.id)

        if request.payment_method == METHOD_UPI and not (request.upi_reference_id or "").strip():
            raise ValidationError("A UPI transaction reference is required for direct UPI orders.")
        payment_status = (
            PAYMENT_PENDING_VERIFICATION if request.payment_method == METHOD_UPI else PAYMENT_PENDING
        )
        order_status = ORDER_PENDING

        cursor.execute(
            """
            INSERT INTO orders
                (order_number, user_id, address_id, subtotal, delivery_charge, discount_amount,
                 total_amount, payment_method, payment_status, order_status,
                 prescription_status, notes, idempotency_key, created_at, updated_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (idempotency_key) DO NOTHING
            RETURNING id
            """,
            (
                number, user.id, address_id, subtotal, delivery, 0.0, total,
                request.payment_method, payment_status, order_status,
                prescription_status, request.notes, key, datetime.now(timezone.utc), datetime.now(timezone.utc),
            ),
        )
        inserted = cursor.fetchone()
        if inserted is None:
            # A concurrent retry won the race; return the committed order.
            existing = _fetch_order(cursor, key=key, user_id=user.id)
            result = frontend_order(existing)
            result["duplicateRequest"] = True
            return result
        order_db_id = str(inserted["id"])

        for item in order_items:
            cursor.execute(
                """
                INSERT INTO order_items
                    (order_id, product_id, product_name, brand_name, strength, pack_size,
                     product_image, quantity, unit_price, total_price, prescription_required)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    order_db_id, item["product_id"], item["product_name"], item["brand_name"],
                    item["strength"], item["pack_size"], item["product_image"], item["quantity"],
                    item["unit_price"], item["total_price"], item["prescription_required"],
                ),
            )

        cursor.execute(
            """
            INSERT INTO payments
                (order_id, user_id, payment_method, amount, payment_status, payment_gateway,
                 upi_payment_reference, upi_reference_id, created_at, updated_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            RETURNING id
            """,
            (
                order_db_id, user.id, request.payment_method, total, payment_status,
                "Supabase" if request.payment_method == METHOD_COD else (
                    settings.payment_gateway if request.payment_method == METHOD_ONLINE else "Direct UPI"
                ),
                upi_reference(number) if request.payment_method == METHOD_UPI else None,
                request.upi_reference_id if request.payment_method == METHOD_UPI else None,
                datetime.now(timezone.utc), datetime.now(timezone.utc),
            ),
        )
        payment_row = cursor.fetchone()

        for item in order_items:
            cursor.execute(
                """
                UPDATE products
                SET stock_quantity = stock_quantity - %s, updated_at = %s
                WHERE id = %s AND stock_quantity >= %s
                """,
                (item["quantity"], datetime.now(timezone.utc), item["product_id"], item["quantity"]),
            )
            if cursor.rowcount != 1:
                raise OutOfStockError(f"Insufficient stock for {item['product_name']}.")

        # Clearing the cart inside the same transaction keeps it consistent if
        # any later statement fails and the order is rolled back.
        cursor.execute("DELETE FROM cart_items WHERE user_id = %s", (user.id,))
        order = _fetch_order(cursor, order_id=order_db_id, user_id=user.id)
        result = frontend_order(order)
        result["duplicateRequest"] = False
        result["paymentId"] = str(payment_row["id"])
        return result


def _with_profile_data(mapped: list[dict[str, Any]], source_rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Fill customer fields when the order row itself has no profile columns."""
    user_ids = {str(row.get("user_id")) for row in source_rows if row.get("user_id")}
    if not user_ids:
        return mapped
    profiles = {
        str(item["id"]): item
        for item in rows(
            table("profiles")
            .select("id, full_name, email, phone")
            .in_("id", list(user_ids))
            .execute()
        )
    }
    for order, source in zip(mapped, source_rows):
        profile = profiles.get(str(source.get("user_id"))) or {}
        customer = order["customer"]
        customer["name"] = customer["name"] or profile.get("full_name") or ""
        customer["email"] = customer["email"] or profile.get("email") or ""
        customer["phone"] = customer["phone"] or profile.get("phone") or ""
    return mapped


def my_orders(user_id: str) -> list[dict[str, Any]]:
    result = (
        table("orders")
        .select("*, order_items(*), payments(*), addresses(*)")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .limit(200)
        .execute()
    )
    source_rows = rows(result)
    return _with_profile_data([frontend_order(row) for row in source_rows], source_rows)


def get_order(order_id: str, user: Any) -> dict[str, Any]:
    row = one(
        table("orders")
        .select("*, order_items(*), payments(*), addresses(*)")
        .eq("id", order_id)
        .limit(1)
        .execute()
    )
    if not row:
        raise not_found("Order")
    if not user.is_staff and str(row.get("user_id")) != user.id:
        raise NotFoundError("Order not found.")
    mapped = frontend_order(row)
    return _with_profile_data([mapped], [row])[0]


def all_orders(status: str | None = None) -> list[dict[str, Any]]:
    query = table("orders").select("*, order_items(*), payments(*), addresses(*)")
    if status:
        query = query.eq("order_status", status)
    source_rows = rows(query.order("created_at", desc=True).limit(300).execute())
    return _with_profile_data([frontend_order(row) for row in source_rows], source_rows)


def update_status(order_id: str, status: str) -> dict[str, Any]:
    if status not in ORDER_STATUSES:
        raise ValidationError("Invalid order status.")
    row = one(table("orders").select("id, payment_status").eq("id", order_id).limit(1).execute())
    if not row:
        raise not_found("Order")
    update = {"order_status": status, "updated_at": _now()}
    if status == ORDER_CANCELLED and row.get("payment_status") == PAYMENT_PAID:
        update["payment_status"] = "Refunded"
    return table("orders").update(update).eq("id", order_id).execute().data[0]
