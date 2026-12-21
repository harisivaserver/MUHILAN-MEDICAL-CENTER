"""Catalogue reads and administrator catalogue management."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from app.core.database import insert_row, one, rows, table, update_row
from app.core.errors import ConflictError, ValidationError, not_found
from app.models.enums import (
    RX_OTC,
    RX_REQUIRED,
    RX_RESTRICTED,
    SALE_ACTIVE,
    SALE_PENDING,
    SALE_RESTRICTED,
    SALE_STATUSES,
)

DOSAGE_IMAGE_MAP = {
    "Tablet": "assets/images/cat-tablets.svg",
    "Capsule": "assets/images/cat-capsules.svg",
    "Syrup": "assets/images/cat-syrups.svg",
    "Oral Solution": "assets/images/cat-syrups.svg",
    "Cream": "assets/images/cat-creams.svg",
    "Ointment": "assets/images/cat-creams.svg",
    "Solution": "assets/images/cat-creams.svg",
    "Inhaler": "assets/images/cat-inhalers.svg",
    "Injection": "assets/images/cat-injectables.svg",
    "Powder": "assets/images/cat-healthcare.svg",
    "Equipment": "assets/images/cat-equipment.svg",
    "First Aid": "assets/images/cat-firstaid.svg",
    "Protection": "assets/images/cat-protection.svg",
}

SORT_FIELDS = {
    "popularity": lambda p: p["popularity"],
    "price-asc": lambda p: p["price"],
    "price-desc": lambda p: -p["price"],
    "name-asc": lambda p: p["name"].lower(),
    "newest": lambda p: p["created_at"] or "",
}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def category_to_frontend(row: dict[str, Any]) -> dict[str, Any]:
    """Shape a category exactly like the existing JS catalogue expects."""
    return {
        "id": row.get("slug") or str(row.get("id")),
        "dbId": str(row.get("id")),
        "name": row.get("category_name"),
        "shortName": row.get("short_name") or row.get("category_name"),
        "icon": row.get("icon") or "bi-heart-pulse",
        "condition": row.get("condition") or "",
        "description": row.get("description") or "",
        "image": row.get("image_url") or "assets/images/cat-tablets.svg",
        "is_active": bool(row.get("is_active", True)),
    }


def product_to_frontend(row: dict[str, Any], category: dict[str, Any] | None = None) -> dict[str, Any]:
    """Shape a DB product like ``window.MMC_PRODUCTS`` entries.

    The frontend rendering code is unchanged; it only receives DB-backed rows.
    """
    price = float(row.get("price") or 0)
    mrp = float(row.get("mrp") or row.get("discount_price") or price)
    stock = int(row.get("stock_quantity") or 0)
    sale_status = row.get("sale_status") or SALE_PENDING
    rx_status = row.get("rx_status") or (
        RX_RESTRICTED if sale_status == SALE_RESTRICTED else RX_REQUIRED if row.get("requires_prescription") else RX_OTC
    )
    availability = (
        "Out of Stock" if stock <= 0 or sale_status != SALE_ACTIVE else "Limited Stock" if stock <= 20 else "In Stock"
    )
    category_slug = (category or {}).get("slug") or row.get("category_slug") or ""
    return {
        "id": row.get("slug") or str(row.get("id")),
        "dbId": str(row.get("id")),
        "slug": row.get("slug"),
        "name": row.get("product_name"),
        "genericName": row.get("generic_name") or "",
        "brandName": row.get("brand_name") or "",
        "categoryId": category_slug,
        "categoryName": (category or {}).get("category_name") or row.get("category_name") or "General Healthcare",
        "dosageForm": row.get("dosage_form") or "",
        "shopType": row.get("shop_type") or "Healthcare Products",
        "condition": row.get("condition") or "",
        "strength": row.get("strength") or "",
        "packSize": row.get("pack_size") or "",
        "manufacturer": row.get("manufacturer") or "",
        "price": price,
        "mrp": mrp,
        "discountPct": round(((mrp - price) / mrp) * 100) if mrp > price else 0,
        "rxStatus": rx_status,
        "prescriptionRequired": rx_status != RX_OTC,
        "restricted": rx_status == RX_RESTRICTED or sale_status == SALE_RESTRICTED,
        "saleStatus": sale_status,
        "stockQty": stock,
        "availability": availability,
        "popularity": int(row.get("popularity") or 0),
        "featured": bool(row.get("featured")),
        "image": row.get("product_image") or DOSAGE_IMAGE_MAP.get(row.get("dosage_form"), "assets/images/cat-tablets.svg"),
        "description": row.get("description") or "",
        "uses": row.get("uses") or "Catalogue reference only. Confirm indications with a qualified pharmacist or physician.",
        "ingredients": row.get("ingredients") or (
            f"Active ingredient: {row.get('generic_name') or row.get('product_name') or 'Not specified'}. "
            "Refer to the manufacturer's pack insert for the full composition."
        ),
        "storage": row.get("storage_instructions") or "Store in a cool, dry place away from direct sunlight and out of reach of children.",
        "warnings": row.get("warnings") or "Consult a qualified pharmacist or physician before use.",
        "sideEffects": row.get("side_effects") or "Individual reactions vary. Consult your healthcare provider about possible side effects.",
        "manufacturerInfo": row.get("manufacturer_information") or row.get("manufacturer") or "Not specified",
    }


def _all_categories() -> dict[str, dict[str, Any]]:
    return {str(row["id"]): row for row in rows(table("categories").select("*").execute())}


def list_products(
    *,
    search: str | None = None,
    category: str | None = None,
    brand: str | None = None,
    dosage_form: str | None = None,
    shop_type: str | None = None,
    condition: str | None = None,
    rx_status: str | None = None,
    availability: str | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    featured: bool | None = None,
    include_inactive: bool = False,
    sort: str = "popularity",
    page: int = 1,
    page_size: int = 24,
) -> dict[str, Any]:
    category_map = _all_categories()
    query = table("products").select("*")
    if not include_inactive:
        query = query.eq("sale_status", SALE_ACTIVE)
    if category:
        matched = [c for c in category_map.values() if c.get("slug") == category or str(c["id"]) == category]
        ids = {str(c["id"]) for c in matched}
        if not ids:
            return {"items": [], "total": 0, "page": page, "page_size": page_size, "pages": 0}
        query = query.in_("category_id", list(ids))

    raw = rows(query.execute())
    items = [
        product_to_frontend(row, category_map.get(str(row.get("category_id"))))
        for row in raw
    ]

    if search:
        term = search.strip().lower()
        items = [
            p for p in items
            if term in " ".join(
                str(p.get(key) or "") for key in (
                    "name", "genericName", "brandName", "categoryName", "condition", "dosageForm"
                )
            ).lower()
        ]
    if brand:
        items = [p for p in items if p["brandName"] == brand]
    if dosage_form:
        items = [p for p in items if p["dosageForm"] == dosage_form]
    if shop_type:
        items = [p for p in items if p["shopType"] == shop_type]
    if condition:
        items = [p for p in items if p["condition"] == condition]
    if rx_status:
        items = [p for p in items if p["rxStatus"] == rx_status]
    if availability:
        items = [p for p in items if p["availability"] == availability]
    if min_price is not None:
        items = [p for p in items if p["price"] >= min_price]
    if max_price is not None:
        items = [p for p in items if p["price"] <= max_price]
    if featured is not None:
        items = [p for p in items if p["featured"] is featured]

    key = SORT_FIELDS.get(sort, SORT_FIELDS["popularity"])
    items.sort(key=key, reverse=sort == "newest")

    total = len(items)
    pages = (total + page_size - 1) // page_size
    start = (page - 1) * page_size
    return {
        "items": items[start : start + page_size],
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": pages,
    }


def _find_product(identifier: str) -> dict[str, Any] | None:
    result = table("products").select("*").eq("slug", identifier).limit(1).execute()
    found = one(result)
    if found:
        return found
    try:
        import uuid

        uuid.UUID(identifier)
    except (ValueError, TypeError):
        return None
    return one(table("products").select("*").eq("id", identifier).limit(1).execute())


def get_product(identifier: str, *, include_inactive: bool = False) -> dict[str, Any]:
    row = _find_product(identifier)
    if not row:
        raise not_found("Product")
    if not include_inactive and row.get("sale_status") != SALE_ACTIVE:
        raise not_found("Product")
    categories = _all_categories()
    product = product_to_frontend(row, categories.get(str(row.get("category_id"))))
    details = one(table("product_details").select("*").eq("product_id", row["id"]).limit(1).execute())
    if details:
        mapped = {
            "ingredients": details.get("ingredients"),
            "uses": details.get("uses"),
            "storage": details.get("storage_instructions"),
            "warnings": details.get("warnings"),
            "sideEffects": details.get("side_effects"),
            "manufacturerInfo": details.get("manufacturer_information"),
        }
        product["details"] = mapped
        # The existing product-details page reads these fields at top level.
        # Only overwrite a default when verified data actually exists.
        for key, value in mapped.items():
            if value:
                product[key] = value
    return product


def get_details(identifier: str) -> dict[str, Any]:
    product = get_product(identifier)
    if "details" not in product:
        raise not_found("Product details")
    return product["details"]


def list_categories(*, include_inactive: bool = False) -> list[dict[str, Any]]:
    query = table("categories").select("*")
    if not include_inactive:
        query = query.eq("is_active", True)
    return [category_to_frontend(row) for row in rows(query.execute())]


def get_category(identifier: str) -> dict[str, Any]:
    result = table("categories").select("*").eq("slug", identifier).limit(1).execute()
    row = one(result)
    if not row:
        raise not_found("Category")
    return category_to_frontend(row)


def products_for_category(identifier: str, *, page: int = 1, page_size: int = 24) -> dict[str, Any]:
    category = get_category(identifier)
    return list_products(category=category["id"], page=page, page_size=page_size)


def featured_products(limit: int = 12) -> list[dict[str, Any]]:
    return list_products(featured=True, page_size=limit)["items"]


def filter_options() -> dict[str, Any]:
    products = list_products(page_size=10000)["items"]
    return {
        "categories": list_categories(),
        "brands": sorted({p["brandName"] for p in products if p["brandName"]}),
        "dosage_forms": sorted({p["dosageForm"] for p in products if p["dosageForm"]}),
        "shop_types": sorted({p["shopType"] for p in products if p["shopType"]}),
        "conditions": sorted({p["condition"] for p in products if p["condition"]}),
        "rx_statuses": [RX_OTC, RX_REQUIRED, RX_RESTRICTED],
        "availability": ["In Stock", "Limited Stock", "Out of Stock"],
        "min_price": min((p["price"] for p in products), default=0),
        "max_price": max((p["price"] for p in products), default=0),
    }


def _validate_category(category_id: str) -> None:
    if not one(table("categories").select("id").eq("id", category_id).limit(1).execute()):
        raise ValidationError("The selected category does not exist.")


def create_product(payload: dict[str, Any]) -> dict[str, Any]:
    data = dict(payload)
    if "category_id" not in data:
        raise ValidationError("category_id is required.")
    _validate_category(str(data["category_id"]))
    if data.get("rx_status") not in (None, RX_OTC, RX_REQUIRED, RX_RESTRICTED):
        raise ValidationError("Invalid rx_status.")
    if data.get("sale_status") and data["sale_status"] not in SALE_STATUSES:
        raise ValidationError("Invalid sale_status.")
    if data["rx_status"] == RX_RESTRICTED or data.get("restricted"):
        data["sale_status"] = SALE_RESTRICTED
        data["requires_prescription"] = True
    else:
        data.setdefault("sale_status", SALE_PENDING)
    data.setdefault("created_at", _now())
    data["updated_at"] = _now()
    slug = data.get("slug") or str(data.get("product_name", "")).lower().replace(" ", "-")
    if one(table("products").select("id").eq("slug", slug).limit(1).execute()):
        raise ConflictError("A product with this slug already exists.")
    data["slug"] = slug
    return insert_row("products", data)


def update_product(identifier: str, payload: dict[str, Any]) -> dict[str, Any]:
    current = _find_product(identifier)
    if not current:
        raise not_found("Product")
    data = dict(payload)
    if "category_id" in data:
        _validate_category(str(data["category_id"]))
    if data.get("rx_status") == RX_RESTRICTED or data.get("restricted"):
        data["sale_status"] = SALE_RESTRICTED
    if "slug" in data and data["slug"] != current.get("slug"):
        duplicate = one(table("products").select("id").eq("slug", data["slug"]).limit(1).execute())
        if duplicate:
            raise ConflictError("A product with this slug already exists.")
    data["updated_at"] = _now()
    return update_row("products", data, key="id", value=current["id"])


def delete_product(identifier: str) -> None:
    current = _find_product(identifier)
    if not current:
        raise not_found("Product")
    table("products").delete().eq("id", current["id"]).execute()


def create_category(payload: dict[str, Any]) -> dict[str, Any]:
    data = dict(payload)
    if not data.get("slug"):
        data["slug"] = str(data.get("category_name", "")).lower().replace(" ", "-")
    if one(table("categories").select("id").eq("slug", data["slug"]).limit(1).execute()):
        raise ConflictError("A category with this slug already exists.")
    data.setdefault("created_at", _now())
    return insert_row("categories", data)


def update_category(identifier: str, payload: dict[str, Any]) -> dict[str, Any]:
    current = one(table("categories").select("*").eq("slug", identifier).limit(1).execute())
    if not current:
        raise not_found("Category")
    return update_row("categories", dict(payload), key="id", value=current["id"])


def delete_category(identifier: str) -> None:
    current = one(table("categories").select("*").eq("slug", identifier).limit(1).execute())
    if not current:
        raise not_found("Category")
    if one(table("products").select("id").eq("category_id", current["id"]).limit(1).execute()):
        raise ConflictError("This category still contains products. Move them before deleting it.")
    table("categories").delete().eq("id", current["id"]).execute()
