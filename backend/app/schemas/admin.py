"""Admin dashboard schemas."""

from __future__ import annotations

from pydantic import BaseModel


class DashboardOut(BaseModel):
    total_customers: int
    total_products: int
    total_orders: int
    pending_orders: int
    completed_orders: int
    total_sales: float
    pending_prescriptions: int
    pending_upi_verifications: int
    low_stock_products: int
