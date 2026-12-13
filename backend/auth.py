"""In-memory demo login, constant-time verification, and role dependencies."""

from __future__ import annotations

import hmac
import math
import os
import secrets
import time
from collections.abc import Callable
from dataclasses import dataclass
from typing import Literal

from dotenv import load_dotenv
from fastapi import Depends, Header, HTTPException, Request

from backend import config

RoleLiteral = Literal["admin", "user"]

TOKEN_TTL_SECONDS = 8 * 60 * 60
RATE_LIMIT_MAX_FAILURES = 5
RATE_LIMIT_WINDOW_SECONDS = 60.0

INVALID_CREDENTIALS_MSG = "Invalid phone or password"
NOT_CONFIGURED_MSG = "Demo login not configured"

# Load project-root .env at module startup without printing or overwriting process env.
load_dotenv(config.PROJECT_ROOT / ".env", override=False)


@dataclass(frozen=True)
class TokenSession:
    role: RoleLiteral
    expires_at: float


_tokens: dict[str, TokenSession] = {}
_failed_attempts: dict[str, list[float]] = {}
_clock: Callable[[], float] = time.monotonic


def reset_auth_state() -> None:
    """Clear in-memory tokens and rate-limit buckets (primarily for tests)."""
    _tokens.clear()
    _failed_attempts.clear()


def normalize_phone(raw_phone: str) -> str:
    """Strip whitespace and '+' characters, dropping leading '91' on 12-digit numbers."""
    cleaned = "".join(ch for ch in raw_phone if not ch.isspace() and ch != "+")
    if len(cleaned) == 12 and cleaned.startswith("91"):
        cleaned = cleaned[2:]
    return cleaned


def _get_configured_credentials() -> tuple[bytes, bytes, bytes, bytes]:
    if os.environ.get("DEMO_LOGIN_ENABLED", "").strip() != "true":
        raise HTTPException(status_code=503, detail=NOT_CONFIGURED_MSG)

    admin_phone_raw = os.environ.get("DEMO_ADMIN_PHONE", "")
    admin_password = os.environ.get("DEMO_ADMIN_PASSWORD", "")
    user_phone_raw = os.environ.get("DEMO_USER_PHONE", "")
    user_password = os.environ.get("DEMO_USER_PASSWORD", "")

    admin_phone = normalize_phone(admin_phone_raw)
    user_phone = normalize_phone(user_phone_raw)

    if not admin_phone or not admin_password or not user_phone or not user_password:
        raise HTTPException(status_code=503, detail=NOT_CONFIGURED_MSG)

    return (
        admin_phone.encode("utf-8"),
        admin_password.encode("utf-8"),
        user_phone.encode("utf-8"),
        user_password.encode("utf-8"),
    )


def _client_key(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def _prune_failures(client_id: str, now: float) -> list[float]:
    cutoff = now - RATE_LIMIT_WINDOW_SECONDS
    recent = [ts for ts in _failed_attempts.get(client_id, []) if ts > cutoff]
    if recent:
        _failed_attempts[client_id] = recent
    else:
        _failed_attempts.pop(client_id, None)
    return recent


def _prune_expired_state(now: float) -> None:
    """Drop expired tokens and empty/stale rate-limit buckets to bound memory."""
    expired_tokens = [tok for tok, sess in _tokens.items() if now >= sess.expires_at]
    for tok in expired_tokens:
        _tokens.pop(tok, None)

    cutoff = now - RATE_LIMIT_WINDOW_SECONDS
    stale_clients = [
        cid for cid, stamps in _failed_attempts.items() if not any(ts > cutoff for ts in stamps)
    ]
    for cid in stale_clients:
        _failed_attempts.pop(cid, None)


def authenticate_user(phone: str, password: str, request: Request) -> tuple[str, RoleLiteral, int]:
    """Authenticate phone/password against env credentials and issue an in-memory token."""
    admin_phone_b, admin_pw_b, user_phone_b, user_pw_b = _get_configured_credentials()

    now = _clock()
    _prune_expired_state(now)
    client_id = _client_key(request)
    recent_failures = _prune_failures(client_id, now)
    if len(recent_failures) >= RATE_LIMIT_MAX_FAILURES:
        oldest = recent_failures[0]
        retry_after = max(1, math.ceil((oldest + RATE_LIMIT_WINDOW_SECONDS) - now))
        raise HTTPException(
            status_code=429,
            detail="Too many failed login attempts. Try again later.",
            headers={"Retry-After": str(retry_after)},
        )

    submitted_phone_b = normalize_phone(phone).encode("utf-8")
    submitted_pw_b = password.encode("utf-8")

    # Always compare both accounts cleanly without short-circuiting.
    admin_phone_ok = hmac.compare_digest(submitted_phone_b, admin_phone_b)
    admin_pw_ok = hmac.compare_digest(submitted_pw_b, admin_pw_b)
    admin_match = admin_phone_ok & admin_pw_ok

    user_phone_ok = hmac.compare_digest(submitted_phone_b, user_phone_b)
    user_pw_ok = hmac.compare_digest(submitted_pw_b, user_pw_b)
    user_match = user_phone_ok & user_pw_ok

    if admin_match:
        role: RoleLiteral = "admin"
    elif user_match:
        role = "user"
    else:
        recent_failures.append(now)
        _failed_attempts[client_id] = recent_failures
        raise HTTPException(status_code=401, detail=INVALID_CREDENTIALS_MSG)

    token = secrets.token_urlsafe(32)
    _tokens[token] = TokenSession(role=role, expires_at=now + TOKEN_TTL_SECONDS)
    return token, role, TOKEN_TTL_SECONDS


def _extract_bearer_token(authorization: str | None) -> str:
    if not authorization:
        raise HTTPException(status_code=401, detail="Not authenticated")
    scheme, sep, token = authorization.strip().partition(" ")
    if not sep or scheme.lower() != "bearer" or not token.strip():
        raise HTTPException(status_code=401, detail="Not authenticated")
    return token.strip()


def get_current_token_and_session(
    authorization: str | None = Header(default=None),
) -> tuple[str, TokenSession]:
    """Validate Authorization: Bearer token against in-memory store and expiry."""
    token = _extract_bearer_token(authorization)
    session = _tokens.get(token)
    if session is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    if _clock() >= session.expires_at:
        _tokens.pop(token, None)
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return token, session


def get_current_session(
    token_and_session: tuple[str, TokenSession] = Depends(get_current_token_and_session),
) -> TokenSession:
    """Return active TokenSession for authenticated requests."""
    return token_and_session[1]


def revoke_token(token: str) -> None:
    """Remove an active token from the in-memory store."""
    _tokens.pop(token, None)


def require_role(required_role: RoleLiteral):
    """FastAPI dependency factory enforcing an exact session role."""

    def _dependency(session: TokenSession = Depends(get_current_session)) -> TokenSession:
        if session.role != required_role:
            raise HTTPException(status_code=403, detail="Forbidden")
        return session

    return _dependency
