"""Payment workflows: COD, verified gateway payments and manual UPI verification."""

from __future__ import annotations

import hashlib
import hmac
import json
from datetime import datetime, timezone
from typing import Any

import httpx

from app.core.config import (
    get_settings,
    require_merchant_upi,
    require_payment_gateway,
)
from app.core.database import one, rows, table
from app.core.errors import NotFoundError, PaymentError, ValidationError
from app.core.security import secure_compare
from app.models.enums import METHOD_COD, METHOD_ONLINE, METHOD_UPI, PAYMENT_PAID, PAYMENT_PENDING_VERIFICATION


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _order_and_payment(order_id: str, user_id: str | None = None) -> tuple[dict[str, Any], dict[str, Any]]:
    query = table("orders").select("*").eq("id", order_id).limit(1)
    order = one(query.execute())
    if not order:
        raise not_found_order()
    if user_id and str(order.get("user_id")) != user_id:
        raise not_found_order()
    payment = one(table("payments").select("*").eq("order_id", order_id).order("created_at", desc=True).limit(1).execute())
    if not payment:
        raise NotFoundError("Payment record not found.")
    return order, payment


def not_found_order() -> NotFoundError:
    return NotFoundError("Order not found.")


def create_payment_flow(order_id: str, user_id: str) -> dict[str, Any]:
    order, payment = _order_and_payment(order_id, user_id)
    method = order.get("payment_method")
    amount = float(order.get("total_amount") or 0)

    if method == METHOD_COD:
        return {
            "method": METHOD_COD,
            "paymentStatus": order.get("payment_status"),
            "amount": amount,
            "message": "Pay cash on delivery. An administrator records collection.",
        }

    if method == METHOD_UPI:
        settings = require_merchant_upi()
        return {
            "method": METHOD_UPI,
            "merchantUpiId": settings.merchant_upi_id,
            "paymentReference": payment.get("upi_payment_reference"),
            "amount": amount,
            "paymentStatus": payment.get("payment_status"),
            "message": "Pay using the merchant UPI ID and submit the UTR for manual verification.",
        }

    if method == METHOD_ONLINE:
        settings = require_payment_gateway()
        try:
            response = httpx.post(
                f"{settings.payment_gateway_api_url.rstrip('/')}/orders",
                auth=(settings.payment_gateway_key, settings.payment_gateway_secret),
                json={
                    "amount": int(round(amount * 100)),
                    "currency": "INR",
                    "receipt": order.get("order_number"),
                    "notes": {"order_id": str(order["id"]), "order_number": order.get("order_number")},
                },
                timeout=20.0,
            )
        except httpx.HTTPError as exc:
            raise PaymentError("The payment gateway is unavailable.") from exc
        if response.status_code >= 300:
            raise PaymentError("The payment gateway rejected the payment request.")
        gateway_order = response.json()
        gateway_order_id = gateway_order.get("id")
        if not gateway_order_id:
            raise PaymentError("The payment gateway returned an invalid order.")
        table("payments").update(
            {"gateway_order_id": gateway_order_id, "updated_at": _now()}
        ).eq("id", payment["id"]).execute()
        return {
            "method": METHOD_ONLINE,
            "gateway": settings.payment_gateway,
            "gatewayKey": settings.payment_gateway_key,
            "gatewayOrderId": gateway_order_id,
            "amount": gateway_order.get("amount"),
            "currency": gateway_order.get("currency", "INR"),
        }

    raise ValidationError("This order has no supported payment method.")


def _gateway_payment_status(payment_id: str) -> dict[str, Any]:
    settings = require_payment_gateway()
    try:
        response = httpx.get(
            f"{settings.payment_gateway_api_url.rstrip('/')}/payments/{payment_id}",
            auth=(settings.payment_gateway_key, settings.payment_gateway_secret),
            timeout=20.0,
        )
    except httpx.HTTPError as exc:
        raise PaymentError("Unable to confirm payment with the gateway.") from exc
    if response.status_code != 200:
        raise PaymentError("The gateway could not confirm this payment.")
    return response.json()


def _mark_paid(payment_id: str, order_id: str, transaction_id: str) -> None:
    table("payments").update(
        {
            "payment_status": PAYMENT_PAID,
            "transaction_id": transaction_id,
            "updated_at": _now(),
        }
    ).eq("id", payment_id).execute()
    table("orders").update(
        {"payment_status": PAYMENT_PAID, "updated_at": _now()}
    ).eq("id", order_id).execute()


def verify_gateway_payment(order_id: str, gateway_payment_id: str, signature: str, user_id: str) -> dict[str, Any]:
    order, payment = _order_and_payment(order_id, user_id)
    if order.get("payment_method") != METHOD_ONLINE:
        raise ValidationError("This order was not placed with online payment.")
    settings = require_payment_gateway()
    gateway_order_id = payment.get("gateway_order_id")
    if not gateway_order_id:
        raise PaymentError("No gateway order exists for this payment.")

    expected = hmac.new(
        settings.payment_gateway_secret.encode("utf-8"),
        f"{gateway_order_id}|{gateway_payment_id}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    if not secure_compare(expected, signature):
        raise PaymentError("Payment signature verification failed.")

    gateway_payment = _gateway_payment_status(gateway_payment_id)
    status = str(gateway_payment.get("status") or "").lower()
    if status not in ("captured", "authorized") or str(gateway_payment.get("order_id")) != str(gateway_order_id):
        raise PaymentError("The gateway has not confirmed a successful payment.")
    if float(order.get("total_amount") or 0) != float(gateway_payment.get("amount") or 0) / 100:
        raise PaymentError("The gateway amount does not match this order.")
    _mark_paid(str(payment["id"]), str(order["id"]), gateway_payment_id)
    return {"paymentStatus": PAYMENT_PAID, "transactionId": gateway_payment_id, "orderStatus": order.get("order_status")}


def verify_webhook(raw_body: bytes, signature_header: str | None) -> dict[str, Any]:
    settings = require_payment_gateway()
    secret = settings.payment_webhook_secret or settings.payment_gateway_secret
    if not signature_header:
        raise PaymentError("Missing webhook signature.")
    expected = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    if not secure_compare(expected, signature_header):
        raise PaymentError("Webhook signature verification failed.")
    try:
        event = json.loads(raw_body)
    except (ValueError, TypeError) as exc:
        raise ValidationError("Webhook body is not valid JSON.") from exc

    payload = event.get("payload", {}).get("payment", {}).get("entity", {})
    payment_id = payload.get("id")
    gateway_order_id = payload.get("order_id")
    if not payment_id or not gateway_order_id:
        return {"received": True, "ignored": True}

    payment = one(table("payments").select("*").eq("gateway_order_id", gateway_order_id).limit(1).execute())
    if not payment:
        return {"received": True, "ignored": True}
    gateway_payment = _gateway_payment_status(payment_id)
    if str(gateway_payment.get("status") or "").lower() not in ("captured", "authorized"):
        return {"received": True, "verified": False}
    order_id = str(payment["order_id"])
    _mark_paid(str(payment["id"]), order_id, payment_id)
    return {"received": True, "verified": True, "orderId": order_id}


def submit_upi_reference(order_id: str, reference: str, user_id: str) -> dict[str, Any]:
    reference = reference.strip()
    if len(reference) < 6:
        raise ValidationError("The UPI transaction reference must be at least 6 characters.")
    order, payment = _order_and_payment(order_id, user_id)
    if order.get("payment_method") != METHOD_UPI:
        raise ValidationError("This order was not placed with direct UPI.")
    if payment.get("payment_status") == PAYMENT_PAID:
        raise PaymentError("This payment has already been verified.")
    table("payments").update(
        {
            "upi_reference_id": reference,
            "payment_status": PAYMENT_PENDING_VERIFICATION,
            "updated_at": _now(),
        }
    ).eq("id", payment["id"]).execute()
    return {
        "paymentStatus": PAYMENT_PENDING_VERIFICATION,
        "message": "UPI reference recorded. Payment will be confirmed only after administrator verification.",
    }


def admin_verify_payment(
    payment_id: str,
    verified: bool,
    note: str | None = None,
    reviewer_id: str | None = None,
) -> dict[str, Any]:
    payment = one(table("payments").select("*").eq("id", payment_id).limit(1).execute())
    if not payment:
        raise NotFoundError("Payment not found.")
    status = PAYMENT_PAID if verified else "Failed"
    table("payments").update(
        {
            "payment_status": status,
            "verification_notes": note,
            "verified_by": reviewer_id or "",
            "updated_at": _now(),
        }
    ).eq("id", payment_id).execute()
    table("orders").update(
        {"payment_status": status, "updated_at": _now()}
    ).eq("id", payment["order_id"]).execute()
    return {"paymentId": str(payment["id"]), "paymentStatus": status}


def my_payments(user_id: str) -> list[dict[str, Any]]:
    return rows(table("payments").select("*").eq("user_id", user_id).order("created_at", desc=True).execute())


def all_payments() -> list[dict[str, Any]]:
    return rows(table("payments").select("*").order("created_at", desc=True).limit(300).execute())


def pending_upi_count() -> int:
    result = table("payments").select("id", count="exact").eq("payment_status", PAYMENT_PENDING_VERIFICATION).execute()
    return int(getattr(result, "count", 0) or 0)


def public_payment_config() -> dict[str, Any]:
    """Expose only non-secret, customer-facing payment configuration."""
    settings = get_settings()
    merchant = (settings.merchant_upi_id or "").strip()
    return {
        "merchantUpiId": merchant or None,
        "upiEnabled": bool(merchant),
        "onlineEnabled": bool(
            settings.payment_gateway_key
            and settings.payment_gateway_secret
            and settings.payment_gateway_api_url
        ),
        "gateway": settings.payment_gateway if settings.payment_gateway_key else None,
    }
