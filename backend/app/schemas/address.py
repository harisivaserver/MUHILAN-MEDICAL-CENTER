"""Address schemas."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class AddressCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    full_name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=8, max_length=20)
    address_line_1: str = Field(min_length=3, max_length=200)
    address_line_2: str | None = Field(default=None, max_length=200)
    city: str = Field(min_length=2, max_length=80)
    state: str = Field(min_length=2, max_length=80)
    postal_code: str = Field(min_length=3, max_length=20)
    address_type: str = Field(default="Home", max_length=30)
    is_default: bool = False

    def frontend_compatible(self) -> dict:
        """Map to the labels used by account.html while keeping DB columns."""
        return {
            "label": self.address_type,
            "street": self.address_line_1,
            "city": self.city,
            "state": self.state,
            "postal": self.postal_code,
        }


class AddressUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = Field(default=None, min_length=8, max_length=20)
    address_line_1: str | None = Field(default=None, min_length=3, max_length=200)
    address_line_2: str | None = Field(default=None, max_length=200)
    city: str | None = Field(default=None, min_length=2, max_length=80)
    state: str | None = Field(default=None, min_length=2, max_length=80)
    postal_code: str | None = Field(default=None, min_length=3, max_length=20)
    address_type: str | None = Field(default=None, max_length=30)
    is_default: bool | None = None
