"""Payment schemas."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class PaymentCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    order_id: str = Field(min_length=1)


class GatewayVerifyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    order_id: str = Field(min_length=1)
    gateway_payment_id: str = Field(min_length=1)
    gateway_signature: str = Field(min_length=1)


class UpiReferenceRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    order_id: str = Field(min_length=1)
    transaction_reference: str = Field(min_length=6, max_length=120)


class PaymentVerifyAdminRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    verified: bool = True
    note: str | None = Field(default=None, max_length=300)
