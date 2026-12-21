"""Shared pytest fixtures for the MMC backend."""

from __future__ import annotations

import sys
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

BACKEND = Path(__file__).resolve().parents[1]
if str(BACKEND) not in sys.path:
    sys.path.insert(0, str(BACKEND))

from main import app  # noqa: E402
from app.core.deps import CurrentUser  # noqa: E402


@pytest.fixture()
def client():
    app.dependency_overrides.clear()
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def auth_user(role: str = "customer", user_id: str = "user-1") -> CurrentUser:
    return CurrentUser(
        id=user_id,
        email="customer@example.test",
        role=role,
        token="test-token",
        profile={"full_name": "Test Customer", "phone": "9876543210"},
        claims={"sub": user_id},
    )


class FakeResult:
    def __init__(self, data, count=None):
        self.data = data
        self.count = len(data) if count is None else count


class FakeQuery:
    """Small chainable stand-in for the Supabase table query builder."""

    def __init__(self, store: list[dict]):
        self.store = store
        self._rows = store
        self._filters: list[tuple] = []
        self._pending = None
        self._limit = None

    def select(self, *args, **kwargs):
        return self

    def eq(self, key, value):
        self._filters.append(("eq", key, value))
        return self

    def in_(self, key, values):
        self._filters.append(("in", key, set(values)))
        return self

    def lte(self, key, value):
        self._filters.append(("lte", key, value))
        return self

    def gte(self, key, value):
        self._filters.append(("gte", key, value))
        return self

    def order(self, key, desc=False):
        self._rows = sorted(self._rows, key=lambda row: row.get(key) or "", reverse=desc)
        return self

    def limit(self, count):
        self._limit = count
        return self

    def insert(self, payload):
        self._pending = ("insert", payload)
        return self

    def update(self, payload):
        self._pending = ("update", payload)
        return self

    def delete(self):
        self._pending = ("delete",)
        return self

    def _matches(self, row) -> bool:
        for kind, key, value in self._filters:
            actual = row.get(key)
            if kind == "eq" and actual != value:
                return False
            if kind == "in" and actual not in value:
                return False
            if kind == "lte" and (actual is None or actual > value):
                return False
            if kind == "gte" and (actual is None or actual < value):
                return False
        return True

    def execute(self):
        if self._pending and self._pending[0] == "insert":
            row = dict(self._pending[1])
            row.setdefault("id", f"generated-{len(self.store) + 1}")
            self.store.append(row)
            self._rows = [row]
        elif self._pending and self._pending[0] == "update":
            matched = [row for row in self.store if self._matches(row)]
            for row in matched:
                row.update(self._pending[1])
            self._rows = matched
        elif self._pending and self._pending[0] == "delete":
            keep = []
            for row in self.store:
                if not self._matches(row):
                    keep.append(row)
            self.store[:] = keep
            self._rows = []
        else:
            self._rows = [row for row in self.store if self._matches(row)]

        result = list(self._rows)
        if self._limit is not None:
            result = result[: self._limit]
        self._pending = None
        self._limit = None
        self._filters = []
        return FakeResult(result)


class FakeSupabase:
    def __init__(self, data: dict[str, list[dict]]):
        self.data = data

    def table(self, name):
        return FakeQuery(self.data.setdefault(name, []))


@pytest.fixture()
def fake_db(monkeypatch):
    data: dict[str, list[dict]] = {}
    client = FakeSupabase(data)
    import app.core.database as database

    monkeypatch.setattr(database, "supabase_client", lambda: client)
    return data


@pytest.fixture()
def no_credentials(monkeypatch):
    from app.core import config

    settings = SimpleNamespace(
        supabase_url=None,
        supabase_anon_key=None,
        supabase_service_role_key=None,
        supabase_db_url=None,
        jwt_secret="test-secret",
        cors_origins=("http://localhost:3000",),
        app_name="MMC Test",
        frontend_url="http://localhost:3000",
        prescription_bucket="prescriptions",
        prescription_max_size_mb=5,
        prescription_signed_url_ttl=300,
        free_delivery_threshold=499,
        delivery_charge=49,
        max_cart_quantity=20,
        payment_gateway="razorpay",
        payment_gateway_key="",
        payment_gateway_secret="",
        payment_gateway_api_url="https://api.razorpay.com/v1",
        payment_webhook_secret="",
        merchant_upi_id="",
        environment="test",
    )
    monkeypatch.setattr(config, "get_settings", lambda: settings)
    # Services import get_settings by name at module import time.
    imported_modules = [
        "app.core.database",
        "app.utils.files",
        "app.services.auth_service",
        "app.services.product_service",
        "app.services.cart_service",
        "app.services.prescription_service",
        "app.services.order_service",
        "app.services.payment_service",
    ]
    import importlib

    for name in imported_modules:
        module = importlib.import_module(name)
        if hasattr(module, "get_settings"):
            monkeypatch.setattr(module, "get_settings", lambda: settings)
    return settings
