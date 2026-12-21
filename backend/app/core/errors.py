"""Consistent API error types and JSON error payloads."""

from __future__ import annotations

from typing import Any


class AppError(Exception):
    """Base class for every expected, client-facing API failure."""

    status_code: int = 400
    code: str = "bad_request"

    def __init__(
        self,
        message: str,
        *,
        status_code: int | None = None,
        code: str | None = None,
        details: Any = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        if status_code is not None:
            self.status_code = status_code
        if code is not None:
            self.code = code
        self.details = details

    def to_dict(self) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "success": False,
            "message": self.message,
            "code": self.code,
        }
        if self.details is not None:
            payload["details"] = self.details
        return payload


class UnauthorizedError(AppError):
    status_code = 401
    code = "unauthorized"


class ForbiddenError(AppError):
    status_code = 403
    code = "forbidden"


class NotFoundError(AppError):
    status_code = 404
    code = "not_found"


class ConflictError(AppError):
    status_code = 409
    code = "conflict"


class ValidationError(AppError):
    status_code = 422
    code = "validation_error"


class OutOfStockError(AppError):
    status_code = 409
    code = "out_of_stock"


class PrescriptionRequiredError(AppError):
    status_code = 409
    code = "prescription_required"


class PaymentError(AppError):
    status_code = 402
    code = "payment_error"


class ConfigurationError(AppError):
    status_code = 503
    code = "configuration_error"


class DatabaseError(AppError):
    status_code = 503
    code = "database_error"


def not_found(resource: str) -> NotFoundError:
    return NotFoundError(f"{resource} not found.")


def unauthorized(message: str = "Authentication is required.") -> UnauthorizedError:
    return UnauthorizedError(message)


def forbidden(message: str = "You do not have permission to perform this action.") -> ForbiddenError:
    return ForbiddenError(message)
