"""Automated checks for the MMC backend and frontend integration.

External systems (Supabase, PostgreSQL, payment gateways) are mocked. These
tests verify application logic and wiring only; they do not claim live service
availability.
"""

from __future__ import annotations

import asyncio
import json
import re
from io import BytesIO
from pathlib import Path
from types import SimpleNamespace

import pytest
from starlette.datastructures import Headers
from starlette.datastructures import UploadFile as StarletteUploadFile

from app.core import database
from app.core.errors import ConflictError, ForbiddenError, PaymentError, UnauthorizedError, ValidationError
from app.core.security import decode_access_token
from app.schemas.auth import LoginRequest
from app.services import auth_service, cart_service, order_service, payment_service, prescription_service

from .conftest import auth_user


ROOT = Path(__file__).resolve().parents[2]
FRONTEND = ROOT / "muhilan-medical-center"
BACKEND = ROOT / "backend"


# ---------------------------------------------------------------------------
# Application shell, security and configuration
# ---------------------------------------------------------------------------

def test_health_docs_and_standard_envelope(client, no_credentials):
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"
    assert client.get("/docs").status_code == 200
    assert client.get("/redoc").status_code == 200

    response = client.get("/api/payments/config")
    body = response.json()
    assert response.status_code == 200
    assert set(body) == {"success", "message", "data"}
    assert body["success"] is True
    assert body["data"]["upiEnabled"] is False


def test_registration_rejects_client_supplied_admin_role(client, no_credentials):
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Attempted Admin",
            "email": "attacker@example.test",
            "phone": "9876543210",
            "password": "secret123",
            "role": "admin",
        },
    )
    assert response.status_code == 422
    assert response.json()["code"] == "validation_error"


def test_tampered_jwt_is_rejected(no_credentials):
    with pytest.raises(UnauthorizedError):
        decode_access_token("not-a-valid-jwt", settings=no_credentials)


def test_payment_config_exposes_no_secrets(client, no_credentials):
    no_credentials.payment_gateway_key = "public_test_key"
    no_credentials.payment_gateway_secret = "TOP_SECRET_VALUE"
    no_credentials.merchant_upi_id = "merchant@example"
    response = client.get("/api/payments/config")
    text = response.text
    assert response.json()["data"]["merchantUpiId"] == "merchant@example"
    assert "TOP_SECRET_VALUE" not in text
    assert "public_test_key" not in text


def test_env_example_contains_placeholders_only():
    text = (BACKEND / ".env.example").read_text(encoding="utf-8")
    for key in (
        "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "JWT_SECRET",
        "PAYMENT_GATEWAY_SECRET", "MERCHANT_UPI_ID",
    ):
        assert key in text
    assert "YOUR_" in text
    assert "https://YOUR_PROJECT.supabase.co" in text


# ---------------------------------------------------------------------------
# Authentication and role-based access
# ---------------------------------------------------------------------------

def test_login_role_comes_from_database_profile(monkeypatch, fake_db, no_credentials):
    fake_db["profiles"] = [{
        "id": "user-1", "full_name": "Real Customer", "email": "member@example.com",
        "phone": "9876543210", "role": "customer",
    }]

    class FakeAuth:
        def sign_in_with_password(self, payload):
            return SimpleNamespace(
                session=SimpleNamespace(access_token="token", refresh_token="refresh", expires_in=3600),
                user=SimpleNamespace(id="user-1", email="member@example.com"),
            )

    monkeypatch.setattr(auth_service, "supabase_client", lambda: SimpleNamespace(auth=FakeAuth()))
    result = auth_service.login(LoginRequest(email="member@example.com", password="password123"))
    assert result["user"]["role"] == "customer"
    assert result["user"]["name"] == "Real Customer"


def test_customer_cannot_reach_admin_dashboard(client, no_credentials, fake_db, monkeypatch):
    from app.core.deps import current_user
    from app.routes import admin

    app = client.app
    app.dependency_overrides[current_user] = lambda: auth_user("customer")
    response = client.get("/api/admin/dashboard")
    assert response.status_code == 403

    app.dependency_overrides[current_user] = lambda: auth_user("admin", "admin-1")
    monkeypatch.setattr(admin, "_count", lambda *args, **kwargs: 1)
    monkeypatch.setattr(admin, "rows", lambda query: [])
    monkeypatch.setattr(payment_service, "pending_upi_count", lambda: 0)
    response = client.get("/api/admin/dashboard")
    assert response.status_code == 200
    assert response.json()["data"]["total_orders"] == 1
    app.dependency_overrides.clear()


# ---------------------------------------------------------------------------
# Catalogue and cart
# ---------------------------------------------------------------------------

def test_public_products_exclude_pending_and_restricted_rows(client, fake_db, no_credentials):
    fake_db["categories"] = [{"id": "cat-1", "slug": "pain-relief", "category_name": "Pain Relief", "is_active": True}]
    fake_db["products"] = [
        {
            "id": "p-active", "slug": "active-item", "category_id": "cat-1", "product_name": "Active Item",
            "price": 100, "mrp": 120, "stock_quantity": 30, "sale_status": "Active",
            "rx_status": "OTC", "requires_prescription": False, "featured": True, "popularity": 10,
        },
        {
            "id": "p-pending", "slug": "pending-item", "category_id": "cat-1", "product_name": "Pending Item",
            "price": 50, "mrp": 60, "stock_quantity": 30, "sale_status": "Pending Review",
            "rx_status": "OTC", "requires_prescription": False, "featured": False, "popularity": 10,
        },
        {
            "id": "p-restricted", "slug": "restricted-item", "category_id": "cat-1", "product_name": "Restricted Item",
            "price": 500, "mrp": 600, "stock_quantity": 30, "sale_status": "Restricted",
            "rx_status": "RESTRICTED", "requires_prescription": True, "featured": False, "popularity": 10,
        },
    ]
    response = client.get("/api/products?page_size=100")
    assert response.status_code == 200
    ids = [item["id"] for item in response.json()["data"]["items"]]
    assert ids == ["active-item"]


def test_cart_uses_database_price_not_client_price(client, monkeypatch, fake_db, no_credentials):
    from app.core.deps import current_user

    fake_db["products"] = [{
        "id": "p-1", "slug": "test-tablet", "product_name": "Test Tablet", "price": 999,
        "mrp": 1200, "stock_quantity": 20, "sale_status": "Active", "rx_status": "OTC",
        "requires_prescription": False, "category_id": "cat-1",
    }]
    fake_db["categories"] = [{"id": "cat-1", "slug": "pain-relief", "category_name": "Pain Relief"}]
    monkeypatch.setattr(cart_service, "_resolve_product", lambda identifier: fake_db["products"][0])
    client.app.dependency_overrides[current_user] = lambda: auth_user()

    response = client.post(
        "/api/cart/add",
        json={"product_id": "test-tablet", "quantity": 2},
    )
    assert response.status_code == 200
    item = response.json()["data"]["items"][0]
    assert item["price"] == 999.0
    assert item["name"] == "Test Tablet"
    assert item["qty"] == 2
    client.app.dependency_overrides.clear()


def test_restricted_product_cannot_be_added_to_cart(monkeypatch, no_credentials):
    monkeypatch.setattr(cart_service, "_resolve_product", lambda identifier: {
        "id": "p-rx", "sale_status": "Restricted", "rx_status": "RESTRICTED",
        "restricted": True, "stock_quantity": 10,
    })
    with pytest.raises(ConflictError):
        cart_service.add_item("user-1", "restricted-item", 1)


def test_cart_totals_follow_configured_delivery_threshold(fake_db, no_credentials):
    no_credentials.free_delivery_threshold = 2000
    fake_db["cart_items"] = [{"id": "c-1", "user_id": "user-1", "product_id": "p-1", "quantity": 1}]
    fake_db["products"] = [{
        "id": "p-1", "slug": "test-tablet", "product_name": "Test Tablet", "price": 500,
        "mrp": 600, "stock_quantity": 20, "sale_status": "Active", "rx_status": "OTC",
        "requires_prescription": False, "category_id": "cat-1",
    }]
    fake_db["categories"] = [{"id": "cat-1", "slug": "pain-relief", "category_name": "Pain Relief"}]
    totals = cart_service.get_cart("user-1")
    assert totals["subtotal"] == 500.0
    assert totals["delivery"] == 49.0
    assert totals["grandTotal"] == 549.0


# ---------------------------------------------------------------------------
# Prescriptions and payments
# ---------------------------------------------------------------------------

def test_prescription_upload_rejects_webp(no_credentials):
    upload = StarletteUploadFile(
        filename="rx.webp",
        file=BytesIO(b"RIFF0000WEBPfake"),
        headers=Headers({"content-type": "image/webp"}),
    )
    with pytest.raises(ValidationError):
        asyncio.run(prescription_service_upload(upload))


async def prescription_service_upload(upload):
    from app.utils.files import validate_prescription_upload

    return await validate_prescription_upload(upload)


def test_prescription_upload_accepts_real_png_signature(no_credentials):
    png = b"\x89PNG\r\n\x1a\n" + b"rest-of-file"
    upload = StarletteUploadFile(
        filename="rx.png", file=BytesIO(png), headers=Headers({"content-type": "image/png"})
    )
    validated = asyncio.run(prescription_service_upload(upload))
    assert validated.extension == "png"
    assert validated.content_type == "image/png"


def test_prescription_is_owner_scoped(client, no_credentials, fake_db, monkeypatch):
    from app.core.deps import current_user

    fake_db["prescriptions"] = [{
        "id": "rx-1", "user_id": "someone-else", "file_url": "user-2/rx.png",
        "file_type": "image/png", "verification_status": "Pending",
    }]
    client.app.dependency_overrides[current_user] = lambda: auth_user("customer", "user-1")
    response = client.get("/api/prescriptions/rx-1")
    assert response.status_code == 403
    client.app.dependency_overrides.clear()


def test_cannot_review_own_prescription(fake_db, no_credentials):
    fake_db["prescriptions"] = [{
        "id": "rx-1", "user_id": "pharmacist-1", "verification_status": "Pending",
    }]
    with pytest.raises(ForbiddenError):
        prescription_service.review("rx-1", "pharmacist-1", "pharmacist", "Approved", None)


def test_upi_submission_never_marks_payment_paid(fake_db, no_credentials):
    fake_db["orders"] = [{"id": "o-1", "user_id": "user-1", "payment_method": "Direct UPI"}]
    fake_db["payments"] = [{
        "id": "pay-1", "order_id": "o-1", "user_id": "user-1",
        "payment_status": "Pending", "upi_reference_id": None,
    }]
    result = payment_service.submit_upi_reference("o-1", "UTR123456789", "user-1")
    assert result["paymentStatus"] == "Pending Verification"
    assert fake_db["payments"][0]["payment_status"] == "Pending Verification"
    assert fake_db["orders"][0].get("payment_status") is None


def test_webhook_signature_is_verified(monkeypatch, no_credentials):
    monkeypatch.setattr(payment_service, "require_payment_gateway", lambda: no_credentials)
    with pytest.raises(PaymentError):
        payment_service.verify_webhook(json.dumps({}).encode(), "bad-signature")


# ---------------------------------------------------------------------------
# Orders and database artefacts
# ---------------------------------------------------------------------------

def test_order_retry_returns_existing_order(monkeypatch, no_credentials):
    existing = {
        "id": "order-1", "order_number": "MMC-TEST-1", "user_id": "user-1",
        "created_at": "2026-01-01T00:00:00Z", "full_name": "Test Customer",
        "email": "member@example.com", "phone": "9876543210", "address": {},
        "items": [], "payments": [], "subtotal": 100, "delivery_charge": 49,
        "discount_amount": 0, "total_amount": 149, "payment_method": "COD",
        "payment_status": "Pending", "order_status": "Pending",
    }
    calls = []

    class FakeCursor:
        pass

    from contextlib import contextmanager

    @contextmanager
    def fake_transaction():
        yield FakeCursor()

    monkeypatch.setattr(database, "transaction", fake_transaction)
    monkeypatch.setattr(order_service, "transaction", fake_transaction)
    monkeypatch.setattr(order_service, "_fetch_order", lambda cursor, **kwargs: (calls.append(1), existing)[1])

    request = SimpleNamespace(
        items=[SimpleNamespace(product_id="test-tablet", quantity=1)],
        idempotency_key="retry-key", prescription_id=None,
        payment_method="COD", upi_reference_id=None, notes=None,
        address_id=None, delivery_address=None,
    )
    result = order_service.create_order(auth_user(), request)
    assert result["duplicateRequest"] is True
    assert result["orderId"] == "MMC-TEST-1"
    assert len(calls) == 1


def test_frontend_order_maps_joined_address_and_profile():
    mapped = order_service.frontend_order({
        "id": "order-1",
        "order_number": "MMC-TEST-1",
        "created_at": "2026-01-01T00:00:00Z",
        "full_name": "Joined Customer",
        "email": "joined@example.com",
        "phone": "9876543210",
        "address": {
            "address_line_1": "1 Main Street",
            "city": "Nairobi",
            "state": "Nairobi County",
            "postal_code": "00100",
        },
        "items": [],
        "payments": [],
    })
    assert mapped["customer"] == {
        "name": "Joined Customer",
        "email": "joined@example.com",
        "phone": "9876543210",
    }
    assert mapped["address"]["street"] == "1 Main Street"


def test_order_projection_joins_address_and_profile():
    assert "LEFT JOIN public.addresses" in order_service.ORDER_SELECT
    assert "LEFT JOIN public.profiles" in order_service.ORDER_SELECT


def test_missing_order_returns_404_envelope(client, no_credentials, fake_db, monkeypatch):
    from app.core.deps import current_user

    client.app.dependency_overrides[current_user] = lambda: auth_user()
    response = client.get("/api/orders/missing-order")
    assert response.status_code == 404
    assert response.json()["success"] is False
    assert response.json()["code"] == "not_found"
    client.app.dependency_overrides.clear()


def test_schema_declares_all_required_tables():
    schema = (BACKEND / "database" / "schema.sql").read_text(encoding="utf-8")
    required = [
        "profiles", "categories", "products", "product_details", "addresses",
        "prescriptions", "orders", "order_items", "payments", "wishlist", "cart_items",
    ]
    for table in required:
        assert re.search(rf"create table if not exists public\.{table}\b", schema), table
    for table in required:
        assert re.search(rf"alter table public\.{table} enable row level security", schema), table


def test_seed_preserves_all_95_products_and_12_categories():
    seed = (BACKEND / "database" / "seed.sql").read_text(encoding="utf-8")
    categories = len(re.findall(r"insert into public\.categories", seed))
    products = len(re.findall(r"insert into public\.products", seed))
    assert categories == 12
    assert products == 95
    assert "'Pending Review'" in seed
    activation = (BACKEND / "database" / "activate_catalogue.sql").read_text(encoding="utf-8")
    assert "sale_status = 'Active'" in activation
    assert "rx_status in ('OTC', 'RX')" in activation


def test_frontend_no_longer_contains_hardcoded_upi_or_demo_success():
    checkout_js = (FRONTEND / "js" / "checkout.js").read_text(encoding="utf-8")
    checkout_html = (FRONTEND / "checkout.html").read_text(encoding="utf-8")
    assert "muhilanmeds@upi" not in checkout_js
    assert "muhilanmeds@upi" not in checkout_html
    assert "Frontend Demo State" not in checkout_html
    assert "window.MMC_API.createOrder(" in checkout_js
    assert "/api/orders/create" in (FRONTEND / "js" / "api.js").read_text(encoding="utf-8")


def test_api_bridge_is_loaded_by_every_page():
    pages = sorted(FRONTEND.glob("*.html"))
    assert len(pages) >= 19
    for page in pages:
        content = page.read_text(encoding="utf-8")
        assert 'src="js/config.js"' in content, page.name
        assert 'src="js/api.js"' in content, page.name
