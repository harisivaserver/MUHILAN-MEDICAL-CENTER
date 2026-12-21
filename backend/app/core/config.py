"""Environment-driven configuration for the MMC backend.

No credential has a production default. Endpoints that need a credential call
``require_*`` helpers, so the API can still start and serve /docs and /health
while the deployment is being configured.
"""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

from .errors import ConfigurationError

_ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(_ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # Supabase
    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""
    supabase_db_url: str = ""
    jwt_secret: str = ""

    # Application / CORS
    app_name: str = "MUHILAN MEDICAL CENTER API"
    environment: str = "development"
    frontend_url: str = "http://localhost:3000"
    api_base_path: str = "/api"

    # Storage / uploads
    prescription_bucket: str = "prescriptions"
    prescription_max_size_mb: int = 5
    prescription_signed_url_ttl: int = 600

    # Commerce rules
    free_delivery_threshold: float = 499.0
    delivery_charge: float = 49.0
    max_cart_quantity: int = 20

    # Payment gateway (Razorpay-compatible by default)
    payment_gateway: str = "razorpay"
    payment_gateway_key: str = ""
    payment_gateway_secret: str = ""
    payment_webhook_secret: str = ""
    payment_gateway_api_url: str = "https://api.razorpay.com/v1"
    merchant_upi_id: str = ""

    @property
    def cors_origins(self) -> list[str]:
        origins = {origin.strip() for origin in self.frontend_url.split(",") if origin.strip()}
        origins.add("http://localhost:3000")
        origins.add("http://127.0.0.1:3000")
        return sorted(origins)

    @property
    def is_production(self) -> bool:
        return self.environment.lower() == "production"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


def require_supabase(settings: Settings | None = None) -> Settings:
    settings = settings or get_settings()
    if not settings.supabase_url or not settings.supabase_service_role_key:
        raise ConfigurationError(
            "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured."
        )
    return settings


def require_db_url(settings: Settings | None = None) -> Settings:
    settings = settings or get_settings()
    if not settings.supabase_db_url:
        raise ConfigurationError("SUPABASE_DB_URL must be configured.")
    return settings


def require_payment_gateway(settings: Settings | None = None) -> Settings:
    settings = settings or get_settings()
    if not settings.payment_gateway_key or not settings.payment_gateway_secret:
        raise ConfigurationError("Payment gateway credentials are not configured.")
    return settings


def require_merchant_upi(settings: Settings | None = None) -> Settings:
    settings = settings or get_settings()
    if not settings.merchant_upi_id:
        raise ConfigurationError("MERCHANT_UPI_ID is not configured.")
    return settings
