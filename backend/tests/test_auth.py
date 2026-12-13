"""Tests for demo credential auth, rate limiting, role guards, and credential generator."""

from __future__ import annotations

import os
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend import auth
from backend.main import app
from backend.scripts import make_demo_credentials

DEMO_ENV_VARS = (
    "DEMO_LOGIN_ENABLED",
    "DEMO_ADMIN_PHONE",
    "DEMO_ADMIN_PASSWORD",
    "DEMO_USER_PHONE",
    "DEMO_USER_PASSWORD",
)

SYNTHETIC_ADMIN_PHONE = "9000000091"
SYNTHETIC_ADMIN_PW = "synthetic-admin-pass"
SYNTHETIC_USER_PHONE = "9000000092"
SYNTHETIC_USER_PW = "synthetic-user-pass"


@pytest.fixture(autouse=True)
def isolated_auth_state(monkeypatch: pytest.MonkeyPatch):
    """Reset in-memory tokens/rate limits and isolate env vars for each test."""
    auth.reset_auth_state()
    for key in DEMO_ENV_VARS:
        monkeypatch.delenv(key, raising=False)
    yield
    auth.reset_auth_state()


def _enable_synthetic_auth(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DEMO_LOGIN_ENABLED", "true")
    monkeypatch.setenv("DEMO_ADMIN_PHONE", SYNTHETIC_ADMIN_PHONE)
    monkeypatch.setenv("DEMO_ADMIN_PASSWORD", SYNTHETIC_ADMIN_PW)
    monkeypatch.setenv("DEMO_USER_PHONE", SYNTHETIC_USER_PHONE)
    monkeypatch.setenv("DEMO_USER_PASSWORD", SYNTHETIC_USER_PW)


def test_both_roles_login_and_me_endpoint(monkeypatch: pytest.MonkeyPatch) -> None:
    _enable_synthetic_auth(monkeypatch)
    with TestClient(app) as client:
        admin_resp = client.post(
            "/login",
            json={"phone": SYNTHETIC_ADMIN_PHONE, "password": SYNTHETIC_ADMIN_PW},
        )
        assert admin_resp.status_code == 200
        admin_data = admin_resp.json()
        assert admin_data["role"] == "admin"
        assert admin_data["expires_in"] == 8 * 60 * 60
        assert len(admin_data["token"]) >= 32

        user_resp = client.post(
            "/login",
            json={"phone": SYNTHETIC_USER_PHONE, "password": SYNTHETIC_USER_PW},
        )
        assert user_resp.status_code == 200
        user_data = user_resp.json()
        assert user_data["role"] == "user"
        assert user_data["expires_in"] == 8 * 60 * 60
        assert user_data["token"] != admin_data["token"]

        me_admin = client.get("/me", headers={"Authorization": f"Bearer {admin_data['token']}"})
        assert me_admin.status_code == 200
        assert me_admin.json() == {"role": "admin"}

        me_user = client.get("/me", headers={"Authorization": f"Bearer {user_data['token']}"})
        assert me_user.status_code == 200
        assert me_user.json() == {"role": "user"}


@pytest.mark.parametrize(
    "formatted_phone",
    [
        f"+91 {SYNTHETIC_ADMIN_PHONE}",
        f"+91{SYNTHETIC_ADMIN_PHONE}",
        f"91 {SYNTHETIC_ADMIN_PHONE[:5]} {SYNTHETIC_ADMIN_PHONE[5:]}",
        f" {SYNTHETIC_ADMIN_PHONE[:4]}  {SYNTHETIC_ADMIN_PHONE[4:]} ",
    ],
)
def test_phone_normalization_accepts_plus91_and_spaces(
    monkeypatch: pytest.MonkeyPatch,
    formatted_phone: str,
) -> None:
    _enable_synthetic_auth(monkeypatch)
    with TestClient(app) as client:
        resp = client.post(
            "/login",
            json={"phone": formatted_phone, "password": SYNTHETIC_ADMIN_PW},
        )
        assert resp.status_code == 200
        assert resp.json()["role"] == "admin"


def test_wrong_password_and_wrong_phone_return_identical_401_without_secrets(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _enable_synthetic_auth(monkeypatch)
    bad_pw = "wrong-secret-pw-999"
    bad_phone = "8888888888"

    with TestClient(app) as client:
        wrong_pw_resp = client.post(
            "/login",
            json={"phone": SYNTHETIC_ADMIN_PHONE, "password": bad_pw},
        )
        wrong_phone_resp = client.post(
            "/login",
            json={"phone": bad_phone, "password": SYNTHETIC_ADMIN_PW},
        )

    assert wrong_pw_resp.status_code == 401
    assert wrong_phone_resp.status_code == 401
    assert wrong_pw_resp.json() == {"error": "Invalid phone or password"}
    assert wrong_phone_resp.json() == wrong_pw_resp.json()

    assert bad_pw not in wrong_pw_resp.text
    assert SYNTHETIC_ADMIN_PW not in wrong_phone_resp.text
    assert SYNTHETIC_ADMIN_PHONE not in wrong_pw_resp.text
    assert bad_phone not in wrong_phone_resp.text


@pytest.mark.parametrize(
    "missing_or_disabled",
    [
        ("DEMO_LOGIN_ENABLED", "false"),
        ("DEMO_LOGIN_ENABLED", None),
        ("DEMO_ADMIN_PHONE", None),
        ("DEMO_ADMIN_PASSWORD", None),
        ("DEMO_USER_PHONE", None),
        ("DEMO_USER_PASSWORD", None),
    ],
)
def test_disabled_or_missing_config_returns_503(
    monkeypatch: pytest.MonkeyPatch,
    missing_or_disabled: tuple[str, str | None],
) -> None:
    _enable_synthetic_auth(monkeypatch)
    key, value = missing_or_disabled
    if value is None:
        monkeypatch.delenv(key, raising=False)
    else:
        monkeypatch.setenv(key, value)

    with TestClient(app) as client:
        resp = client.post(
            "/login",
            json={"phone": SYNTHETIC_ADMIN_PHONE, "password": SYNTHETIC_ADMIN_PW},
        )
    assert resp.status_code == 503
    assert resp.json() == {"error": "Demo login not configured"}
    assert SYNTHETIC_ADMIN_PW not in resp.text
    assert SYNTHETIC_ADMIN_PHONE not in resp.text


def test_rate_limit_blocks_sixth_quick_failure_and_ignores_successes(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _enable_synthetic_auth(monkeypatch)
    now = [1000.0]
    monkeypatch.setattr(auth, "_clock", lambda: now[0])

    with TestClient(app) as client:
        # Successful logins do not consume failure slots
        for _ in range(3):
            ok = client.post(
                "/login",
                json={"phone": SYNTHETIC_USER_PHONE, "password": SYNTHETIC_USER_PW},
            )
            assert ok.status_code == 200

        # Five failed attempts return 401
        for attempt in range(5):
            now[0] += 1.0
            fail = client.post(
                "/login",
                json={"phone": SYNTHETIC_USER_PHONE, "password": f"bad-{attempt}"},
            )
            assert fail.status_code == 401

        # Sixth quick failure returns 429 with Retry-After
        now[0] += 1.0
        blocked = client.post(
            "/login",
            json={"phone": SYNTHETIC_USER_PHONE, "password": "bad-6"},
        )
        assert blocked.status_code == 429
        assert int(blocked.headers["retry-after"]) >= 1
        assert "bad-6" not in blocked.text

        # Window expires after 60s
        now[0] += 61.0
        recovered = client.post(
            "/login",
            json={"phone": SYNTHETIC_USER_PHONE, "password": SYNTHETIC_USER_PW},
        )
        assert recovered.status_code == 200


def test_role_guard_expiry_and_logout(monkeypatch: pytest.MonkeyPatch) -> None:
    _enable_synthetic_auth(monkeypatch)
    now = [2000.0]
    monkeypatch.setattr(auth, "_clock", lambda: now[0])

    with TestClient(app) as client:
        admin_token = client.post(
            "/login",
            json={"phone": SYNTHETIC_ADMIN_PHONE, "password": SYNTHETIC_ADMIN_PW},
        ).json()["token"]
        user_token = client.post(
            "/login",
            json={"phone": SYNTHETIC_USER_PHONE, "password": SYNTHETIC_USER_PW},
        ).json()["token"]

        # Missing / invalid token -> 401
        assert client.get("/me").status_code == 401
        assert client.get("/admin/ping").status_code == 401
        bad_tok = "definitely-not-a-valid-token"
        bad_resp = client.get("/me", headers={"Authorization": f"Bearer {bad_tok}"})
        assert bad_resp.status_code == 401
        assert bad_tok not in bad_resp.text

        # User token on admin endpoint -> 403
        forbidden = client.get("/admin/ping", headers={"Authorization": f"Bearer {user_token}"})
        assert forbidden.status_code == 403
        assert user_token not in forbidden.text

        # Admin token on admin endpoint -> 200
        ok_admin = client.get("/admin/ping", headers={"Authorization": f"Bearer {admin_token}"})
        assert ok_admin.status_code == 200
        assert ok_admin.json() == {"status": "ok", "role": "admin"}

        # Logout invalidates token
        logout_resp = client.post("/logout", headers={"Authorization": f"Bearer {admin_token}"})
        assert logout_resp.status_code == 200
        after_logout = client.get("/admin/ping", headers={"Authorization": f"Bearer {admin_token}"})
        assert after_logout.status_code == 401
        assert admin_token not in after_logout.text

        # Expiry after 8 hours invalidates user token
        now[0] += 8 * 60 * 60 + 1
        expired_resp = client.get("/me", headers={"Authorization": f"Bearer {user_token}"})
        assert expired_resp.status_code == 401
        assert user_token not in expired_resp.text


def test_validation_error_on_login_does_not_echo_body(monkeypatch: pytest.MonkeyPatch) -> None:
    _enable_synthetic_auth(monkeypatch)
    with TestClient(app) as client:
        resp = client.post(
            "/login",
            json={"phone": "9000000099"},  # missing password field
        )
    assert resp.status_code == 422
    assert "9000000099" not in resp.text


def test_cors_allows_authorization_and_post() -> None:
    with TestClient(app) as client:
        preflight = client.options(
            "/login",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Authorization, Content-Type",
            },
        )
    assert preflight.status_code == 200
    assert preflight.headers.get("access-control-allow-origin") == "http://localhost:5173"
    allow_headers = preflight.headers.get("access-control-allow-headers", "").lower()
    allow_methods = preflight.headers.get("access-control-allow-methods", "").upper()
    assert "authorization" in allow_headers
    assert "POST" in allow_methods


def test_make_demo_credentials_preserves_other_lines_and_respects_rotate(tmp_path: Path) -> None:
    pw = make_demo_credentials.generate_password()
    assert len(pw) == 14
    assert all(ch not in "0Oo1lI" for ch in pw)
    assert any(ch.isdigit() for ch in pw)
    assert any(ch.isalpha() for ch in pw)

    fake_env = tmp_path / ".env"
    fake_env.write_text("# header comment\nDATA_GOV_API_KEY=keep-me\n", encoding="utf-8")

    exit_code = make_demo_credentials.main([], env_path=fake_env)
    assert exit_code == 0
    written_lines = fake_env.read_text(encoding="utf-8").splitlines()
    assert "# header comment" in written_lines
    assert "DATA_GOV_API_KEY=keep-me" in written_lines
    assert "DEMO_LOGIN_ENABLED=true" in written_lines
    assert "DEMO_ADMIN_PHONE=9000000001" in written_lines
    assert "DEMO_USER_PHONE=9000000002" in written_lines
    # No backup or copy file created next to .env
    assert [p.name for p in tmp_path.iterdir()] == [".env"]

    before_text = fake_env.read_text(encoding="utf-8")
    # Without --rotate, existing lines stay untouched
    assert make_demo_credentials.main([], env_path=fake_env) == 0
    assert fake_env.read_text(encoding="utf-8") == before_text

    # With --rotate, unrelated lines remain and demo passwords change
    assert make_demo_credentials.main(["--rotate"], env_path=fake_env) == 0
    after_text = fake_env.read_text(encoding="utf-8")
    assert after_text != before_text
    assert "DATA_GOV_API_KEY=keep-me" in after_text
    assert [p.name for p in tmp_path.iterdir()] == [".env"]
    assert os.path.basename(str(fake_env)) == ".env"
