"""Pydantic request/response schemas."""

from .address import AddressCreate, AddressUpdate
from .admin import DashboardOut
from .auth import (
    ForgotPasswordRequest,
    LoginRequest,
    ProfileUpdate,
    RegisterRequest,
    ResetPasswordRequest,
)
from .cart import CartAddRequest, CartUpdateRequest
from .order import OrderCreateRequest, OrderItemIn
from .payment import GatewayVerifyRequest, PaymentCreateRequest, UpiReferenceRequest
from .prescription import PrescriptionReviewRequest

__all__ = [
    "AddressCreate",
    "AddressUpdate",
    "DashboardOut",
    "ForgotPasswordRequest",
    "LoginRequest",
    "ProfileUpdate",
    "RegisterRequest",
    "ResetPasswordRequest",
    "CartAddRequest",
    "CartUpdateRequest",
    "OrderCreateRequest",
    "OrderItemIn",
    "PaymentCreateRequest",
    "GatewayVerifyRequest",
    "UpiReferenceRequest",
    "PrescriptionReviewRequest",
]
