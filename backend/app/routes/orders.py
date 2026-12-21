"""Customer order endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.core.deps import CurrentUser, current_user
from app.core.responses import ok
from app.schemas.order import OrderCreateRequest
from app.services import order_service

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.post("/create", summary="Create an order with stock validation and idempotency")
def create_order(payload: OrderCreateRequest, user: CurrentUser = Depends(current_user)):
    return ok(order_service.create_order(user, payload), "Order created successfully.")


@router.get("/my-orders", summary="Get the authenticated customer's order history")
def my_orders(user: CurrentUser = Depends(current_user)):
    return ok(order_service.my_orders(user.id), "Orders retrieved.")


@router.get("/{order_id}", summary="Get one order owned by the customer")
def get_order(order_id: str, user: CurrentUser = Depends(current_user)):
    return ok(order_service.get_order(order_id, user), "Order retrieved.")
