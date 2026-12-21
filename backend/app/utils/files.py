"""Prescription file validation (extension, MIME and real content)."""

from __future__ import annotations

from dataclasses import dataclass

from fastapi import UploadFile

from app.core.config import get_settings
from app.core.errors import ValidationError
from app.models.enums import ALLOWED_PRESCRIPTION_EXTENSIONS, ALLOWED_PRESCRIPTION_MIME

_MAX_BYTES_FALLBACK = 5 * 1024 * 1024


@dataclass(frozen=True)
class ValidatedUpload:
    filename: str
    extension: str
    content_type: str
    content: bytes


def _magic_type(content: bytes) -> str | None:
    if content.startswith(b"%PDF-"):
        return "application/pdf"
    if content.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if content.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    return None


async def validate_prescription_upload(upload: UploadFile) -> ValidatedUpload:
    """Validate a prescription upload and return its bytes.

    Rejects unsupported extensions, declared MIME types that do not match the
    file signature, empty files and files larger than the configured limit.
    WEBP is intentionally rejected: the backend permits only PDF/JPG/JPEG/PNG,
    matching the regulated document policy.
    """
    settings = get_settings()
    max_bytes = settings.prescription_max_size_mb * 1024 * 1024 or _MAX_BYTES_FALLBACK

    filename = (upload.filename or "").strip()
    if not filename or "." not in filename:
        raise ValidationError("The uploaded file must have a filename and extension.")
    extension = filename.rsplit(".", 1)[-1].lower()
    if extension not in ALLOWED_PRESCRIPTION_EXTENSIONS:
        raise ValidationError("Only PDF, JPG, JPEG and PNG prescription files are accepted.")

    content_type = (upload.content_type or "").split(";", 1)[0].strip().lower()
    if content_type and content_type not in ALLOWED_PRESCRIPTION_MIME:
        raise ValidationError("The declared file type is not an accepted prescription format.")

    content = await upload.read(max_bytes + 1)
    if not content:
        raise ValidationError("The uploaded file is empty.")
    if len(content) > max_bytes:
        raise ValidationError(
            f"The uploaded file exceeds the {settings.prescription_max_size_mb} MB limit."
        )

    detected = _magic_type(content[:16])
    if detected is None:
        raise ValidationError("The file content is not a valid PDF, JPG or PNG image.")
    if content_type and detected != content_type:
        raise ValidationError("The declared file type does not match its content.")
    expected_extensions = {
        "application/pdf": {"pdf"},
        "image/jpeg": {"jpg", "jpeg"},
        "image/png": {"png"},
    }
    if extension not in expected_extensions[detected]:
        raise ValidationError("The file extension does not match its content.")

    return ValidatedUpload(
        filename=filename,
        extension=extension,
        content_type=detected,
        content=content,
    )
