"""Authenticated shopping cart endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.core.deps import CurrentUser, current_user
from app.core.responses import ok
from app.schemas.cart import CartAddRequest, CartUpdateRequest
from app.services import cart_service

router = APIRouter(prefix="/cart", tags=["Cart"])


@router.get("", summary="Get the authenticated customer's cart with server-calculated totals")
def get_cart(user: CurrentUser = Depends(current_user)):
    return ok(cart_service.get_cart(user.id), "Cart retrieved.")


@router.post("/add", summary="Add a product to the cart")
def add_item(payload: CartAddRequest, user: CurrentUser = Depends(current_user)):
    return ok(cart_service.add_item(user.id, payload.product_id, payload.quantity), "Item added to cart.")


@router.put("/update/{cart_item_id}", summary="Update the quantity of a cart item")
def update_item(cart_item_id: str, payload: CartUpdateRequest, user: CurrentUser = Depends(current_user)):
    return ok(cart_service.update_item(user.id, cart_item_id, payload.quantity), "Cart item updated.")


@router.delete("/remove/{cart_item_id}", summary="Remove an item from the cart")
def remove_item(cart_item_id: str, user: CurrentUser = Depends(current_user)):
    return ok(cart_service.remove_item(user.id, cart_item_id), "Item removed from cart.")


@router.delete("/clear", summary="Clear the cart")
def clear(user: CurrentUser = Depends(current_user)):
    return ok(cart_service.clear(user.id), "Cart cleared.")
