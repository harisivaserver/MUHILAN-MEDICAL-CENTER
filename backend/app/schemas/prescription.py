"""Prescription review schemas."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class PrescriptionReviewRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: Literal["Under Review", "Approved", "Rejected"]
    review_notes: str | None = Field(default=None, max_length=1000)
