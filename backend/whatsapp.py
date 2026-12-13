"""WhatsApp Cloud API client for sending server-built advice messages."""

from __future__ import annotations

import logging
import os
from typing import Any

import requests
from dotenv import load_dotenv

from backend import config

# Load project-root .env at module startup without logging or overwriting process env.
load_dotenv(config.PROJECT_ROOT / ".env", override=False)

logger = logging.getLogger(__name__)

REQUEST_TIMEOUT_SECONDS = 10
NOT_CONFIGURED_MSG = "WhatsApp is not configured"
SEND_FAILED_MSG = "Could not send WhatsApp message right now. Please try again later."


class WhatsAppConfigError(Exception):
    """Raised when required WhatsApp Cloud API settings are missing."""


class WhatsAppSendError(Exception):
    """Raised when the Meta Cloud API call fails or times out."""


def clean_phone(raw_phone: str) -> str:
    """Keep digits only from a phone number string."""
    return "".join(ch for ch in raw_phone if ch.isdigit())


def mask_phone(raw_phone: str) -> str:
    """Mask a phone number, keeping at most the last 4 digits."""
    digits = clean_phone(raw_phone)
    if len(digits) < 4:
        return "****"
    return f"****{digits[-4:]}"


def get_allowed_numbers() -> set[str]:
    """Return the set of digit-only phone numbers permitted by ALLOWED_NUMBERS."""
    raw = os.environ.get("ALLOWED_NUMBERS", "")
    allowed: set[str] = set()
    for part in raw.split(","):
        cleaned = clean_phone(part)
        if cleaned:
            allowed.add(cleaned)
    return allowed


def _read_whatsapp_config() -> tuple[str, str, str]:
    wa_token = os.environ.get("WA_TOKEN", "").strip()
    phone_id = os.environ.get("PHONE_ID", "").strip()
    api_version = os.environ.get("API_VERSION", "").strip()
    if not wa_token or not phone_id or not api_version:
        raise WhatsAppConfigError(NOT_CONFIGURED_MSG)
    return wa_token, phone_id, api_version


def ensure_configured() -> None:
    """Verify WA_TOKEN, PHONE_ID, and API_VERSION are present."""
    _read_whatsapp_config()


def send_text(phone: str, body: str) -> dict[str, Any]:
    """Send a plain-text WhatsApp message via the Meta Cloud API."""
    wa_token, phone_id, api_version = _read_whatsapp_config()

    to_phone = clean_phone(phone)
    if not to_phone:
        raise ValueError("Invalid phone number")

    url = f"https://graph.facebook.com/{api_version}/{phone_id}/messages"
    headers = {
        "Authorization": f"Bearer {wa_token}",
        "Content-Type": "application/json",
    }
    payload = {
        "messaging_product": "whatsapp",
        "to": to_phone,
        "type": "text",
        "text": {"body": body},
    }

    masked = mask_phone(to_phone)
    logger.info("Sending WhatsApp message to %s", masked)

    try:
        response = requests.post(
            url,
            headers=headers,
            json=payload,
            timeout=REQUEST_TIMEOUT_SECONDS,
        )
    except requests.RequestException as exc:
        logger.warning(
            "WhatsApp send failed for %s: %s",
            masked,
            type(exc).__name__,
        )
        raise WhatsAppSendError(SEND_FAILED_MSG) from exc

    if response.status_code < 200 or response.status_code >= 300:
        logger.warning(
            "WhatsApp send failed for %s: status=%s",
            masked,
            response.status_code,
        )
        raise WhatsAppSendError(SEND_FAILED_MSG)

    logger.info("WhatsApp message accepted for %s", masked)
    return {"status": "accepted"}
