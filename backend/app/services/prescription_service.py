"""Private prescription storage, signed access and pharmacist review."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any

from app.core.config import get_settings
from app.core.database import insert_row, one, rows, supabase_client, table, update_row
from app.core.errors import ForbiddenError, ValidationError, not_found
from app.models.enums import (
    PRESCRIPTION_APPROVED,
    PRESCRIPTION_PENDING,
    PRESCRIPTION_REJECTED,
    PRESCRIPTION_UNDER_REVIEW,
    ROLE_ADMIN,
    ROLE_PHARMACIST,
)

ALLOWED_TRANSITIONS = {
    PRESCRIPTION_PENDING: {PRESCRIPTION_UNDER_REVIEW, PRESCRIPTION_APPROVED, PRESCRIPTION_REJECTED},
    PRESCRIPTION_UNDER_REVIEW: {PRESCRIPTION_APPROVED, PRESCRIPTION_REJECTED},
    PRESCRIPTION_APPROVED: set(),
    PRESCRIPTION_REJECTED: set(),
}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _signed_url(path: str) -> str | None:
    settings = get_settings()
    try:
        result = supabase_client().storage.from_(settings.prescription_bucket).create_signed_url(
            path, settings.prescription_signed_url_ttl
        )
    except Exception:
        return None
    if isinstance(result, dict):
        return result.get("signedURL") or result.get("signed_url")
    if isinstance(result, str):
        return result
    return None


def _public(row: dict[str, Any], *, include_signed_url: bool = True) -> dict[str, Any]:
    item = dict(row)
    item.pop("storage_path", None)
    if include_signed_url:
        item["signedUrl"] = _signed_url(str(row.get("file_url") or ""))
    return item


async def upload(
    *,
    user_id: str,
    upload,
    validated,
    customer_name: str,
    contact_number: str,
    doctor_name: str,
    requested_medicine: str | None,
    customer_notes: str | None,
) -> dict[str, Any]:
    settings = get_settings()
    if len(doctor_name.strip()) < 2:
        raise ValidationError("The prescribing doctor's name is required.")
    object_path = f"{user_id}/{uuid.uuid4().hex}.{validated.extension}"
    try:
        supabase_client().storage.from_(settings.prescription_bucket).upload(
            object_path,
            validated.content,
            {"content-type": validated.content_type, "upsert": False},
        )
    except Exception as exc:
        raise ValidationError("The prescription file could not be stored. Please try again.") from exc

    payload = {
        "user_id": user_id,
        "file_url": object_path,
        "file_name": validated.filename,
        "file_type": validated.content_type,
        "doctor_name": doctor_name.strip(),
        "customer_notes": (
            f"Customer: {customer_name} | Contact: {contact_number} | "
            f"Requested: {requested_medicine or 'Not specified'} | {customer_notes or ''}"
        ).strip(),
        "verification_status": PRESCRIPTION_PENDING,
        "uploaded_at": _now(),
    }
    try:
        return _public(insert_row("prescriptions", payload))
    except Exception:
        # Avoid orphaned private files if the database write fails.
        try:
            supabase_client().storage.from_(settings.prescription_bucket).remove([object_path])
        except Exception:
            pass
        raise


def my_prescriptions(user_id: str) -> list[dict[str, Any]]:
    result = table("prescriptions").select("*").eq("user_id", user_id).order("uploaded_at", desc=True).execute()
    return [_public(row) for row in rows(result)]


def get_prescription(identifier: str, user: Any) -> dict[str, Any]:
    row = one(table("prescriptions").select("*").eq("id", identifier).limit(1).execute())
    if not row:
        raise not_found("Prescription")
    if not user.is_staff and str(row.get("user_id")) != user.id:
        raise ForbiddenError("This prescription belongs to another customer.")
    return _public(row)


def all_prescriptions(status: str | None = None) -> list[dict[str, Any]]:
    query = table("prescriptions").select("*")
    if status:
        query = query.eq("verification_status", status)
    result = query.order("uploaded_at", desc=True).limit(200).execute()
    return [_public(row) for row in rows(result)]


def review(identifier: str, reviewer_id: str, reviewer_role: str, status: str, notes: str | None) -> dict[str, Any]:
    if reviewer_role not in (ROLE_ADMIN, ROLE_PHARMACIST):
        raise ForbiddenError("Only authorised pharmacists or administrators may review prescriptions.")
    row = one(table("prescriptions").select("*").eq("id", identifier).limit(1).execute())
    if not row:
        raise not_found("Prescription")
    if str(row.get("user_id")) == reviewer_id:
        raise ForbiddenError("You cannot review your own prescription.")
    current = row.get("verification_status") or PRESCRIPTION_PENDING
    if status == PRESCRIPTION_UNDER_REVIEW and current not in (PRESCRIPTION_PENDING, PRESCRIPTION_UNDER_REVIEW):
        raise ValidationError("This prescription has already been finally reviewed.")
    if status in (PRESCRIPTION_APPROVED, PRESCRIPTION_REJECTED) and status not in ALLOWED_TRANSITIONS.get(current, set()):
        raise ValidationError(f"A {current} prescription cannot be changed to {status}.")
    if status == PRESCRIPTION_REJECTED and not (notes or "").strip():
        raise ValidationError("A rejection reason is required.")

    return update_row(
        "prescriptions",
        {
            "verification_status": status,
            "review_notes": notes,
            "reviewed_by": reviewer_id,
            "reviewed_at": _now(),
        },
        key="id",
        value=identifier,
    )


def has_approved_prescription(user_id: str) -> bool:
    result = (
        table("prescriptions")
        .select("id")
        .eq("user_id", user_id)
        .eq("verification_status", PRESCRIPTION_APPROVED)
        .limit(1)
        .execute()
    )
    return bool(rows(result))
