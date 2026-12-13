"""Vercel Python serverless entrypoint forwarding /api/* requests to FastAPI."""

from backend.main import app

__all__ = ["app"]
