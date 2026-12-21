"""Server-authoritative shopping cart.

All prices, product names, classifications and stock checks come from the
database. The client only supplies a product identifier and a quantity.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from app.core.config import get_settings
from app.core.database import insert_row, one, rows, table, update_row
from app.core.errors import ConflictError, NotFoundError, OutOfStockError, ValidationError
from app.models.enums import RX_RESTRICTED, SALE_ACTIVE, SALE_RESTRICTED
from app.services import product_service


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _resolve_product(identifier: str) -> dict[str, Any]:
    product = product_service._find_product(identifier)
    if not product:
        raise NotFoundError("Product not found in the catalogue.")
    return product


def _assert_purchasable(product: dict[str, Any], quantity: int) -> None:
    status = product.get("sale_status")
    if status == SALE_RESTRICTED or product.get("rx_status") == RX_RESTRICTED or product.get("restricted"):
        raise ConflictError(
            "This is a restricted hospital/specialist product and cannot be purchased through online checkout."
        )
    if status != SALE_ACTIVE:
        raise ConflictError("This product is not currently available for sale.")
    if int(product.get("stock_quantity") or 0) <= 0:
        raise OutOfStockError("This product is out of stock.")
    if quantity > int(product.get("stock_quantity") or 0):
        raise OutOfStockError("The requested quantity exceeds available stock.")


def _cart_payload(user_id: str) -> list[dict[str, Any]]:
    items = rows(table("cart_items").select("*").eq("user_id", user_id).execute())
    if not items:
        return []
    categories = product_service._all_categories()
    enriched: list[dict[str, Any]] = []
    for item in items:
        product = one(table("products").select("*").eq("id", item["product_id"]).limit(1).execute())
        if not product:
            continue
        view = product_service.product_to_frontend(product, categories.get(str(product.get("category_id"))))
        enriched.append(
            {
                "cartItemId": str(item["id"]),
                **view,
                "qty": int(item["quantity"]),
                "createdAt": item.get("created_at"),
                "updatedAt": item.get("updated_at"),
            }
        )
    return enriched


def get_cart(user_id: str) -> dict[str, Any]:
    settings = get_settings()
    items = _cart_payload(user_id)
    subtotal = round(sum(item["price"] * item["qty"] for item in items), 2)
    delivery = 0.0 if not items or subtotal >= settings.free_delivery_threshold else settings.delivery_charge
    return {
        "items": items,
        "subtotal": subtotal,
        "delivery": delivery,
        "grandTotal": round(subtotal + delivery, 2),
        "hasRxItems": any(item["prescriptionRequired"] for item in items),
        "itemCount": sum(item["qty"] for item in items),
    }


def add_item(user_id: str, identifier: str, quantity: int) -> dict[str, Any]:
    settings = get_settings()
    if quantity < 1 or quantity > settings.max_cart_quantity:
        raise ValidationError(f"Quantity must be between 1 and {settings.max_cart_quantity}.")
    product = _resolve_product(identifier)
    _assert_purchasable(product, quantity)

    existing = one(
        table("cart_items")
        .select("*")
        .eq("user_id", user_id)
        .eq("product_id", product["id"])
        .limit(1)
        .execute()
    )
    if existing:
        next_qty = int(existing["quantity"]) + quantity
        if next_qty > settings.max_cart_quantity:
            next_qty = settings.max_cart_quantity
        if next_qty > int(product["stock_quantity"]):
            raise OutOfStockError("The requested quantity exceeds available stock.")
        update_row(
            "cart_items",
            {"quantity": next_qty, "updated_at": _now()},
            key="id",
            value=existing["id"],
        )
    else:
        insert_row(
            "cart_items",
            {"user_id": user_id, "product_id": product["id"], "quantity": quantity},
        )
    return get_cart(user_id)


def update_item(user_id: str, cart_item_id: str, quantity: int) -> dict[str, Any]:
    settings = get_settings()
    if quantity < 1 or quantity > settings.max_cart_quantity:
        raise ValidationError(f"Quantity must be between 1 and {settings.max_cart_quantity}.")
    item = one(table("cart_items").select("*").eq("id", cart_item_id).eq("user_id", user_id).limit(1).execute())
    if not item:
        raise NotFoundError("Cart item not found.")
    product = one(table("products").select("*").eq("id", item["product_id"]).limit(1).execute())
    if not product:
        raise NotFoundError("Product not found in the catalogue.")
    _assert_purchasable(product, quantity)
    update_row(
        "cart_items",
        {"quantity": quantity, "updated_at": _now()},
        key="id",
        value=cart_item_id,
    )
    return get_cart(user_id)


def remove_item(user_id: str, cart_item_id: str) -> dict[str, Any]:
    item = one(table("cart_items").select("*").eq("id", cart_item_id).eq("user_id", user_id).limit(1).execute())
    if not item:
        raise NotFoundError("Cart item not found.")
    table("cart_items").delete().eq("id", cart_item_id).execute()
    return get_cart(user_id)


def clear(user_id: str) -> dict[str, Any]:
    table("cart_items").delete().eq("user_id", user_id).execute()
    return get_cart(user_id)
