"""Order creation schemas."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import PAYMENT_METHODS


class OrderItemIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    product_id: str = Field(min_length=1, max_length=64)
    quantity: int = Field(ge=1, le=20)


class OrderCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    items: list[OrderItemIn] = Field(min_length=1, max_length=50)
    address_id: str | None = None
    # Used only when address_id is not supplied. A saved address is always
    # re-read from the database; caller-supplied values are never trusted for
    # pricing but are used once for a new address record.
    delivery_address: dict | None = None
    payment_method: str = "COD"
    prescription_id: str | None = None
    upi_reference_id: str | None = Field(default=None, max_length=120)
    idempotency_key: str | None = Field(default=None, max_length=200)
    notes: str | None = Field(default=None, max_length=500)

    @field_validator("payment_method")
    @classmethod
    def valid_method(cls, value: str) -> str:
        if value not in PAYMENT_METHODS:
            raise ValueError(f"payment_method must be one of {', '.join(PAYMENT_METHODS)}")
        return value

    @field_validator("items")
    @classmethod
    def unique_products(cls, items: list[OrderItemIn]) -> list[OrderItemIn]:
        ids = [item.product_id for item in items]
        if len(ids) != len(set(ids)):
            raise ValueError("Duplicate products are not allowed in one order.")
        return items
