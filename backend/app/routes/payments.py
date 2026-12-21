"""Payment initiation, verification and webhook endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request

from app.core.deps import CurrentUser, current_user
from app.core.responses import ok
from app.schemas.payment import GatewayVerifyRequest, PaymentCreateRequest, UpiReferenceRequest
from app.services import payment_service

router = APIRouter(prefix="/payments", tags=["Payments"])


@router.get("/config", summary="Get non-secret, customer-facing payment configuration")
def payment_config():
    return ok(payment_service.public_payment_config(), "Payment configuration retrieved.")


@router.post("/create-order", summary="Start the configured payment workflow for an order")
def create_payment(payload: PaymentCreateRequest, user: CurrentUser = Depends(current_user)):
    return ok(payment_service.create_payment_flow(payload.order_id, user.id), "Payment details prepared.")


@router.post("/verify", summary="Verify a gateway payment server-side")
def verify_payment(payload: GatewayVerifyRequest, user: CurrentUser = Depends(current_user)):
    return ok(
        payment_service.verify_gateway_payment(
            payload.order_id, payload.gateway_payment_id, payload.gateway_signature, user.id
        ),
        "Payment verified.",
    )


@router.post("/upi-reference", summary="Submit a UPI UTR (never marks payment as paid)")
def submit_upi(payload: UpiReferenceRequest, user: CurrentUser = Depends(current_user)):
    return ok(
        payment_service.submit_upi_reference(payload.order_id, payload.transaction_reference, user.id),
        "UPI reference submitted for verification.",
    )


@router.post("/webhook", summary="Server-side payment gateway webhook")
async def webhook(request: Request):
    body = await request.body()
    signature = request.headers.get("x-webhook-signature") or request.headers.get("x-razorpay-signature")
    result = payment_service.verify_webhook(body, signature)
    return ok(result, "Webhook processed.")
