"""Strictly role-protected administration endpoints."""

from __future__ import annotations

from typing import Annotated, Any

from fastapi import APIRouter, Body, Depends
from pydantic import BaseModel, ConfigDict

from app.core.deps import CurrentUser, require_admin, require_staff
from app.core.database import rows, table
from app.models.enums import ORDER_PENDING, PRESCRIPTION_PENDING
from app.core.responses import created, ok
from app.schemas.payment import PaymentVerifyAdminRequest
from app.schemas.prescription import PrescriptionReviewRequest
from app.services import order_service, payment_service, product_service, prescription_service

router = APIRouter(prefix="/admin", tags=["Administration"])


class StatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: str


def _count(table_name: str, *filters: tuple[str, Any]) -> int:
    query = table(table_name).select("id", count="exact")
    for column, value in filters:
        query = query.eq(column, value)
    result = query.execute()
    return int(getattr(result, "count", 0) or 0)


@router.get("/dashboard", summary="Administration dashboard metrics", dependencies=[Depends(require_admin)])
def dashboard():
    paid = rows(table("orders").select("total_amount").eq("payment_status", "Paid").execute())
    low_stock = rows(table("products").select("id").lte("stock_quantity", 10).execute())
    data = {
        "total_customers": _count("profiles", ("role", "customer")),
        "total_products": _count("products"),
        "total_orders": _count("orders"),
        "pending_orders": _count("orders", ("order_status", ORDER_PENDING)),
        "completed_orders": _count("orders", ("order_status", "Delivered")),
        "total_sales": round(sum(float(row.get("total_amount") or 0) for row in paid), 2),
        "pending_prescriptions": _count("prescriptions", ("verification_status", PRESCRIPTION_PENDING)),
        "pending_upi_verifications": payment_service.pending_upi_count(),
        "low_stock_products": len(low_stock),
    }
    return ok(data, "Dashboard metrics retrieved.")


@router.get("/customers", summary="List customer profiles (no credentials exposed)", dependencies=[Depends(require_admin)])
def customers():
    result = (
        table("profiles")
        .select("id, full_name, email, phone, role, created_at")
        .eq("role", "customer")
        .order("created_at", desc=True)
        .limit(300)
        .execute()
    )
    return ok(rows(result), "Customers retrieved.")


@router.get("/orders", summary="List all orders", dependencies=[Depends(require_admin)])
def orders(status: str | None = None):
    return ok(order_service.all_orders(status), "Orders retrieved.")


@router.get("/products", summary="List all products, including inactive ones", dependencies=[Depends(require_admin)])
def products(page: int = 1, page_size: int = 100):
    return ok(product_service.list_products(include_inactive=True, page=page, page_size=page_size), "Products retrieved.")


@router.get(
    "/prescriptions",
    summary="List prescriptions awaiting review",
    dependencies=[Depends(require_staff)],
)
def prescriptions(status: str | None = None):
    return ok(prescription_service.all_prescriptions(status), "Prescriptions retrieved.")


@router.get("/payments", summary="List all payment records", dependencies=[Depends(require_admin)])
def payments():
    return ok(payment_service.all_payments(), "Payments retrieved.")


@router.put("/orders/{order_id}/status", summary="Update an order's fulfilment status", dependencies=[Depends(require_admin)])
def update_order_status(order_id: str, payload: StatusUpdate):
    return ok(order_service.update_status(order_id, payload.status), "Order status updated.")


@router.put("/payments/{payment_id}/verify", summary="Manually verify or reject a payment", dependencies=[Depends(require_admin)])
def verify_payment(payment_id: str, payload: PaymentVerifyAdminRequest, admin: CurrentUser = Depends(require_admin)):
    return ok(
        payment_service.admin_verify_payment(payment_id, payload.verified, payload.note, admin.id),
        "Payment verification recorded.",
    )


@router.put("/prescriptions/{prescription_id}/review", summary="Pharmacist/admin prescription review")
def review_prescription(
    prescription_id: str,
    payload: PrescriptionReviewRequest,
    staff: CurrentUser = Depends(require_staff),
):
    return ok(
        prescription_service.review(
            prescription_id, staff.id, staff.role, payload.status, payload.review_notes
        ),
        "Prescription review recorded.",
    )


@router.post("/products", summary="Create a catalogue product", dependencies=[Depends(require_admin)])
def create_product(payload: Annotated[dict[str, Any], Body()]):
    return created(product_service.create_product(payload), "Product created (pending sale approval unless verified).")


@router.put("/products/{product_id}", summary="Update a catalogue product", dependencies=[Depends(require_admin)])
def update_product(product_id: str, payload: Annotated[dict[str, Any], Body()]):
    return ok(product_service.update_product(product_id, payload), "Product updated.")


@router.delete("/products/{product_id}", summary="Remove a catalogue product", dependencies=[Depends(require_admin)])
def delete_product(product_id: str):
    product_service.delete_product(product_id)
    return ok({"productId": product_id}, "Product deleted.")


@router.post("/categories", summary="Create a category", dependencies=[Depends(require_admin)])
def create_category(payload: Annotated[dict[str, Any], Body()]):
    return created(product_service.create_category(payload), "Category created.")


@router.put("/categories/{category_id}", summary="Update a category", dependencies=[Depends(require_admin)])
def update_category(category_id: str, payload: Annotated[dict[str, Any], Body()]):
    return ok(product_service.update_category(category_id, payload), "Category updated.")


@router.delete("/categories/{category_id}", summary="Delete an empty category", dependencies=[Depends(require_admin)])
def delete_category(category_id: str):
    product_service.delete_category(category_id)
    return ok({"categoryId": category_id}, "Category deleted.")
