"""Vercel Python entrypoint for a backend-only deployment (root = backend/)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from main import app  # noqa: E402

__all__ = ["app"]
