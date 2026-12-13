"""Tests for backend.whatsapp and POST /send using mocked requests and synthetic data."""

from __future__ import annotations

import logging
from datetime import date, timedelta
from pathlib import Path

import pandas as pd
import pytest
import requests
from fastapi.testclient import TestClient

from backend import config, decision, messages, whatsapp
from backend.main import app


def _write_synthetic_csv(path: Path, start: date, days: int) -> None:
    rows = []
    for i in range(days):
        d = start + timedelta(days=i)
        p = 1500.0 + (i % 10) * 10.0
        rows.append(
            {
                "date": d.isoformat(),
                "min_price": p - 50.0,
                "max_price": p + 50.0,
                "modal_price": p,
                "arrival_qty": "",
                "outlier_flag": 0,
            }
        )
    pd.DataFrame(rows).to_csv(path, index=False)


@pytest.fixture()
def send_client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    prev_clean_dir = app.state.clean_dir
    app.state.clean_dir = tmp_path

    _write_synthetic_csv(tmp_path / "hindol.csv", date(2024, 1, 2), 820)
    _write_synthetic_csv(tmp_path / "udala.csv", date(2024, 1, 2), 820)

    monkeypatch.setenv("WA_TOKEN", "synthetic-wa-token-secret")
    monkeypatch.setenv("PHONE_ID", "123456789012345")
    monkeypatch.setenv("API_VERSION", "v20.0")
    monkeypatch.setenv("ALLOWED_NUMBERS", "919000000099")

    with TestClient(app) as client:
        yield client, tmp_path

    app.state.clean_dir = prev_clean_dir
    app.state.clean_dir = config.CLEAN_DATA_DIR


def _base_advice_payload(lang: str = "or") -> dict:
    return {
        "mandi": "Hindol",
        "storage": "cold",
        "quantity_qtl": 10,
        "rent_per_qtl_week": 10,
        "transport_per_qtl": 0,
        "unit": "qtl",
        "lang": lang,
        "message": "FAKE CLIENT FREE TEXT SHOULD NEVER BE SENT",
    }


def test_send_requires_consent_403(send_client, monkeypatch: pytest.MonkeyPatch) -> None:
    client, _ = send_client
    called = False

    def _fail_post(*_args, **_kwargs):
        nonlocal called
        called = True
        raise AssertionError("Meta should not be called without consent")

    monkeypatch.setattr(whatsapp.requests, "post", _fail_post)

    resp = client.post(
        "/send",
        json={
            "phone": "919000000099",
            "consent": False,
            "advice": _base_advice_payload(),
        },
    )
    assert resp.status_code == 403
    assert "error" in resp.json()
    assert "synthetic-wa-token-secret" not in resp.text
    assert called is False


def test_send_rejects_unlisted_phone_403_without_leaking_allowed_list(
    send_client, monkeypatch: pytest.MonkeyPatch
) -> None:
    client, _ = send_client
    called = False

    def _fail_post(*_args, **_kwargs):
        nonlocal called
        called = True
        raise AssertionError("Meta should not be called for disallowed number")

    monkeypatch.setattr(whatsapp.requests, "post", _fail_post)

    resp = client.post(
        "/send",
        json={
            "phone": "919000000088",
            "consent": True,
            "advice": _base_advice_payload(),
        },
    )
    assert resp.status_code == 403
    assert "error" in resp.json()
    assert "919000000099" not in resp.text
    assert "synthetic-wa-token-secret" not in resp.text
    assert called is False


@pytest.mark.parametrize("missing_var", ["WA_TOKEN", "PHONE_ID", "API_VERSION"])
def test_send_missing_config_gives_503_without_calling_meta(
    send_client, monkeypatch: pytest.MonkeyPatch, missing_var: str
) -> None:
    client, _ = send_client
    monkeypatch.delenv(missing_var, raising=False)
    called = False

    def _fail_post(*_args, **_kwargs):
        nonlocal called
        called = True
        raise AssertionError("Meta should not be called when config is missing")

    monkeypatch.setattr(whatsapp.requests, "post", _fail_post)

    resp = client.post(
        "/send",
        json={
            "phone": "919000000099",
            "consent": True,
            "advice": _base_advice_payload(),
        },
    )
    assert resp.status_code == 503
    assert resp.json() == {"error": "WhatsApp is not configured"}
    assert "synthetic-wa-token-secret" not in resp.text
    assert called is False


def test_send_meta_failure_and_timeout_give_502_without_raw_reply_or_token(
    send_client, monkeypatch: pytest.MonkeyPatch
) -> None:
    client, _ = send_client

    class FakeErrorResponse:
        status_code = 400
        text = "RAW_META_SECRET_ERROR_BODY synthetic-wa-token-secret"

    monkeypatch.setattr(whatsapp.requests, "post", lambda *_a, **_kw: FakeErrorResponse())

    resp_http = client.post(
        "/send",
        json={
            "phone": "919000000099",
            "consent": True,
            "advice": _base_advice_payload(),
        },
    )
    assert resp_http.status_code == 502
    assert "error" in resp_http.json()
    assert "RAW_META_SECRET_ERROR_BODY" not in resp_http.text
    assert "synthetic-wa-token-secret" not in resp_http.text

    def _timeout(*_a, **_kw):
        raise requests.Timeout("timed out with synthetic-wa-token-secret")

    monkeypatch.setattr(whatsapp.requests, "post", _timeout)

    resp_timeout = client.post(
        "/send",
        json={
            "phone": "919000000099",
            "consent": True,
            "advice": _base_advice_payload(),
        },
    )
    assert resp_timeout.status_code == 502
    assert "error" in resp_timeout.json()
    assert "synthetic-wa-token-secret" not in resp_timeout.text


def test_send_success_builds_server_message_masks_logs_and_hides_token(
    send_client,
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
) -> None:
    client, tmp_path = send_client
    captured: dict = {}

    class FakeOkResponse:
        status_code = 200
        text = '{"messages":[{"id":"wamid.synthetic"}]}'

    def _fake_post(url: str, headers: dict, json: dict, timeout: int):
        captured["url"] = url
        captured["headers"] = headers
        captured["json"] = json
        captured["timeout"] = timeout
        return FakeOkResponse()

    monkeypatch.setattr(whatsapp.requests, "post", _fake_post)

    # Compute the exact expected server-side message using backend logic
    df = pd.read_csv(tmp_path / "hindol.csv")
    df["date"] = pd.to_datetime(df["date"]).dt.date
    result = decision.advise(
        mandi="hindol",
        quantity_qtl=10,
        storage="cold",
        rent_per_qtl_week=10,
        transport_per_qtl=0,
        df=df,
    )
    _msg_en, expected_or = messages.build_messages("hindol", "cold", result, unit="qtl")

    with caplog.at_level(logging.INFO, logger="backend.whatsapp"):
        resp = client.post(
            "/send",
            json={
                "phone": "+91 90000-00099",
                "consent": True,
                "advice": _base_advice_payload(lang="or"),
            },
        )

    assert resp.status_code == 200
    assert resp.json() == {"status": "accepted"}
    assert "synthetic-wa-token-secret" not in resp.text

    assert captured["url"] == "https://graph.facebook.com/v20.0/123456789012345/messages"
    assert captured["headers"]["Authorization"] == "Bearer synthetic-wa-token-secret"
    assert captured["timeout"] == 10
    assert captured["json"]["messaging_product"] == "whatsapp"
    assert captured["json"]["to"] == "919000000099"
    assert captured["json"]["type"] == "text"
    assert captured["json"]["text"]["body"] == expected_or
    assert "FAKE CLIENT FREE TEXT" not in captured["json"]["text"]["body"]

    # Logs must mask the phone number (only last 4 digits) and never expose token
    log_text = caplog.text
    assert "919000000099" not in log_text
    assert "****0099" in log_text
    assert "synthetic-wa-token-secret" not in log_text


def test_send_invalid_input_returns_422(send_client) -> None:
    client, _ = send_client
    resp = client.post(
        "/send",
        json={
            "phone": "919000000099",
            "consent": True,
            "advice": {
                "mandi": "Hindol",
                "storage": "cold",
                "quantity_qtl": 0,
            },
        },
    )
    assert resp.status_code == 422
    assert "error" in resp.json()
