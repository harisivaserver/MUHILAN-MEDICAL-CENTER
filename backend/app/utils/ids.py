"""Identifier and reference generators for orders and payments."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone


def order_number(user_id: str) -> str:
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d")
    fragment = uuid.uuid5(uuid.NAMESPACE_URL, f"{user_id}:{stamp}:{uuid.uuid4()}").hex[:8].upper()
    return f"MMC-{stamp}-{fragment}"


def idempotency_key(user_id: str, requested_key: str | None, cart_signature: str) -> str:
    """Bind a retry key to a user and to the exact cart being submitted."""
    material = requested_key or cart_signature
    return uuid.uuid5(uuid.NAMESPACE_URL, f"{user_id}:{material}:{cart_signature}").hex


def cart_signature(items: list[dict]) -> str:
    import hashlib
    import json

    normalised = sorted(
        (str(item["product_id"]), int(item["quantity"])) for item in items
    )
    return hashlib.sha256(json.dumps(normalised).encode("utf-8")).hexdigest()


def upi_reference(order_number_value: str) -> str:
    return f"UPI-{order_number_value}-{uuid.uuid4().hex[:10].upper()}"
