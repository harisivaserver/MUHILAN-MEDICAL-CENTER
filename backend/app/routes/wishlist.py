"""Authenticated wishlist endpoints."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field
from fastapi import APIRouter, Depends

from app.core.deps import CurrentUser, current_user
from app.core.database import one, rows, table
from app.core.errors import ConflictError, not_found
from app.core.responses import created, ok
from app.models.enums import SALE_ACTIVE
from app.services import product_service

router = APIRouter(prefix="/wishlist", tags=["Wishlist"])


class WishlistAdd(BaseModel):
    model_config = ConfigDict(extra="forbid")
    product_id: str = Field(min_length=1, max_length=64)


def _wishlist(user_id: str) -> list[dict]:
    entries = rows(table("wishlist").select("*").eq("user_id", user_id).order("created_at", desc=True).execute())
    categories = product_service._all_categories()
    result = []
    for entry in entries:
        product = one(table("products").select("*").eq("id", entry["product_id"]).limit(1).execute())
        if product and product.get("sale_status") == SALE_ACTIVE:
            result.append(product_service.product_to_frontend(product, categories.get(str(product.get("category_id")))))
    return result


@router.get("", summary="List the customer's wishlist products")
def get_wishlist(user: CurrentUser = Depends(current_user)):
    return ok(_wishlist(user.id), "Wishlist retrieved.")


@router.post("/add", summary="Add a product to the wishlist")
def add_to_wishlist(payload: WishlistAdd, user: CurrentUser = Depends(current_user)):
    product = product_service._find_product(payload.product_id)
    if not product:
        raise not_found("Product")
    if product.get("sale_status") != SALE_ACTIVE:
        raise ConflictError("This product is not available for sale.")
    existing = (
        table("wishlist")
        .select("id")
        .eq("user_id", user.id)
        .eq("product_id", product["id"])
        .limit(1)
        .execute()
        .data
    )
    if not existing:
        table("wishlist").insert({"user_id": user.id, "product_id": product["id"]}).execute()
    return created(_wishlist(user.id), "Product saved to wishlist.")


@router.delete("/remove/{product_id}", summary="Remove a product from the wishlist")
def remove_from_wishlist(product_id: str, user: CurrentUser = Depends(current_user)):
    product = product_service._find_product(product_id)
    if not product:
        raise not_found("Product")
    table("wishlist").delete().eq("user_id", user.id).eq("product_id", product["id"]).execute()
    return ok(_wishlist(user.id), "Product removed from wishlist.")
