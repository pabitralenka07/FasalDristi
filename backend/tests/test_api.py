"""FastAPI TestClient tests using synthetic CSV fixtures only (never backend/data/)."""

from __future__ import annotations

from datetime import date, datetime, timedelta
from pathlib import Path

import pandas as pd
import pytest
from fastapi.testclient import TestClient

from backend import config
from backend.main import app


def _write_synthetic_csv(
    path: Path,
    start: date,
    days: int,
    price_fn,
    skip_dates: set[date] | None = None,
) -> None:
    skip = skip_dates or set()
    rows = []
    for i in range(days):
        d = start + timedelta(days=i)
        if d in skip:
            continue
        p = round(float(price_fn(i, d)), 2)
        rows.append(
            {
                "date": d.isoformat(),
                "min_price": round(p * 0.95, 2),
                "max_price": round(p * 1.05, 2),
                "modal_price": p,
                "arrival_qty": "",
                "outlier_flag": 0,
            }
        )
    pd.DataFrame(rows).to_csv(path, index=False)


@pytest.fixture()
def synthetic_client(tmp_path: Path):
    """Provide a TestClient backed exclusively by temporary synthetic CSVs."""
    prev_clean_dir = app.state.clean_dir
    app.state.clean_dir = tmp_path

    # Hindol: 820 days ending 2026-03-31 with a deliberate missing day on 2026-03-20
    _write_synthetic_csv(
        tmp_path / "hindol.csv",
        start=date(2024, 1, 2),
        days=820,
        price_fn=lambda i, _d: 1400.0 + (i % 15) * 10.0,
        skip_dates={date(2026, 3, 20)},
    )
    # Udala: 820 days ending 2026-03-31
    _write_synthetic_csv(
        tmp_path / "udala.csv",
        start=date(2024, 1, 2),
        days=820,
        price_fn=lambda i, _d: 1200.0 + (i % 12) * 10.0,
    )

    with TestClient(app) as client:
        yield client, tmp_path

    app.state.clean_dir = prev_clean_dir


def test_mandis_endpoint_returns_first_and_last_dates(synthetic_client) -> None:
    client, _ = synthetic_client
    resp = client.get("/mandis")
    assert resp.status_code == 200
    body = resp.json()
    assert body["is_sample"] is False
    assert len(body["mandis"]) == 2
    hindol = next(m for m in body["mandis"] if m["id"] == "Hindol")
    assert hindol["district"] == "Dhenkanal"
    assert hindol["first_date"] == "2024-01-02"
    assert hindol["last_date"] == "2026-03-31"


def test_advise_response_shape_and_fixed_messages(synthetic_client) -> None:
    client, _ = synthetic_client
    resp = client.post(
        "/advise",
        json={
            "mandi": "Hindol",
            "storage": "cold",
            "quantity_qtl": 10,
            "rent_per_qtl_week": 10,
            "transport_per_qtl": 0,
            "unit": "qtl",
            "lang": "en",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    expected_keys = {
        "decision",
        "reason",
        "days",
        "latest_price",
        "data_date",
        "break_even_pct",
        "beat_cost_pct",
        "ranges",
        "sell_now_total",
        "hold_total_low",
        "assumptions",
        "message",
        "message_en",
        "message_or",
        "is_sample",
    }
    assert expected_keys.issubset(data.keys())
    assert data["is_sample"] is False
    assert data["data_date"] == "2026-03-31"
    assert "31-03-2026" in data["message_en"]
    assert "31-03-2026" in data["message_or"]
    assert "forecast" not in data["message_en"].lower()
    assert "prediction" not in data["message_en"].lower()
    assert "forecast" not in data["reason"].lower()
    assert "prediction" not in data["reason"].lower()
    assert data["assumptions"]["hold_threshold_pct"] == {
        "value": 30.0,
        "label": "assumption, not confirmed",
    }
    assert data["assumptions"]["sell_threshold_pct"] == {
        "value": 20.0,
        "label": "assumption, not confirmed",
    }
    assert len(data["ranges"]) == 2
    for item in data["ranges"]:
        assert item["mid"] == data["latest_price"]


def test_advise_kg_unit_changes_message_wording_only(synthetic_client) -> None:
    client, _ = synthetic_client
    res_qtl = client.post(
        "/advise",
        json={"mandi": "Hindol", "storage": "none", "quantity_qtl": 10, "unit": "qtl"},
    ).json()
    res_kg = client.post(
        "/advise",
        json={"mandi": "Hindol", "storage": "none", "quantity_qtl": 10, "unit": "kg"},
    ).json()

    assert res_kg["decision"] == "SELL"
    assert res_kg["latest_price"] == res_qtl["latest_price"]
    assert res_kg["sell_now_total"] == res_qtl["sell_now_total"]
    assert "per kg" in res_kg["message_en"]
    assert "କିଗ୍ରା" in res_kg["message_or"]


def test_advise_no_storage_gives_sell(synthetic_client) -> None:
    client, _ = synthetic_client
    resp = client.post(
        "/advise",
        json={"mandi": "Udala", "storage": "none", "quantity_qtl": 5},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["decision"] == "SELL"
    assert body["hold_total_low"] is None


def test_advise_as_of_time_travel_ignores_future_mutations(synthetic_client) -> None:
    client, tmp_path = synthetic_client
    payload = {
        "mandi": "Hindol",
        "storage": "cold",
        "quantity_qtl": 10,
        "as_of": "2026-02-15",
    }
    before = client.post("/advise", json=payload).json()

    csv_path = tmp_path / "hindol.csv"
    df = pd.read_csv(csv_path)
    mask = pd.to_datetime(df["date"]).dt.date > date(2026, 2, 15)
    df.loc[mask, "modal_price"] = 9999.0
    df.to_csv(csv_path, index=False)

    after = client.post("/advise", json=payload).json()
    assert before == after


def test_bad_input_returns_422_and_non_potato_crop_rejected(synthetic_client) -> None:
    client, _ = synthetic_client

    bad_qty = client.post(
        "/advise",
        json={"mandi": "Hindol", "storage": "cold", "quantity_qtl": 0},
    )
    assert bad_qty.status_code == 422
    assert "error" in bad_qty.json()

    bad_crop = client.post(
        "/advise",
        json={
            "mandi": "Hindol",
            "storage": "cold",
            "quantity_qtl": 10,
            "crop": "Onion",
        },
    )
    assert bad_crop.status_code == 422
    assert "potato" in bad_crop.json()["error"].lower()


def test_unknown_mandi_gives_404_and_missing_file_gives_503(synthetic_client, tmp_path: Path) -> None:
    client, _ = synthetic_client

    r404 = client.post(
        "/advise",
        json={"mandi": "Cuttack", "storage": "cold", "quantity_qtl": 10},
    )
    assert r404.status_code == 404
    assert "error" in r404.json()

    empty_dir = tmp_path / "empty"
    empty_dir.mkdir()
    app.state.clean_dir = empty_dir
    try:
        r503 = client.get("/mandis")
        assert r503.status_code == 503
        assert "error" in r503.json()
    finally:
        app.state.clean_dir = config.CLEAN_DATA_DIR


def test_history_keeps_gaps_and_actual_handles_missing_and_future(synthetic_client) -> None:
    client, _ = synthetic_client

    hist = client.get("/history", params={"mandi": "Hindol", "days": 15}).json()
    dates = [pt["date"] for pt in hist["prices"]]
    assert "2026-03-20" not in dates
    assert hist["as_of"] == "2026-03-31"

    # For as_of = 2026-03-13: day +7 is 2026-03-20 (missing -> null), day +14 is 2026-03-27 (recorded)
    act_missing = client.get("/actual", params={"mandi": "Hindol", "as_of": "2026-03-13"}).json()
    assert act_missing["day_7"]["date"] == "2026-03-20"
    assert act_missing["day_7"]["modal_price"] is None
    assert act_missing["day_14"]["date"] == "2026-03-27"
    assert act_missing["day_14"]["modal_price"] is not None

    # Future after latest recorded date (2026-03-31) -> null
    act_future = client.get("/actual", params={"mandi": "Hindol", "as_of": "2026-03-28"}).json()
    assert act_future["day_7"]["modal_price"] is None
    assert act_future["day_14"]["modal_price"] is None


def test_cors_allows_localhost_5173_only(synthetic_client) -> None:
    client, _ = synthetic_client
    allowed = client.get("/mandis", headers={"Origin": "http://localhost:5173"})
    assert allowed.headers.get("access-control-allow-origin") == "http://localhost:5173"

    blocked = client.get("/mandis", headers={"Origin": "http://example.com"})
    assert blocked.headers.get("access-control-allow-origin") is None


def test_advise_decision_thresholds_and_incomplete_data(synthetic_client) -> None:
    client, tmp_path = synthetic_client

    # Overwrite hindol.csv with synthetic 20-day cycles to exercise 30% / 20% thresholds via HTTP
    for spike_days, expected_decision in ((7, "HOLD"), (5, "NOT_SURE"), (3, "SELL")):
        _write_synthetic_csv(
            tmp_path / "hindol.csv",
            start=date(2024, 1, 2),
            days=800,
            price_fn=lambda i, _d, k=spike_days: 1200.0 if (i % 20) < k else 1000.0,
        )
        resp = client.post(
            "/advise",
            json={"mandi": "Hindol", "storage": "cold", "quantity_qtl": 10},
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["decision"] == expected_decision
        assert body["is_sample"] is False
        assert body["assumptions"]["hold_threshold_pct"] == {
            "value": 30.0,
            "label": "assumption, not confirmed",
        }
        assert body["assumptions"]["sell_threshold_pct"] == {
            "value": 20.0,
            "label": "assumption, not confirmed",
        }

    # Incomplete data (< 2 years of history) still returns NOT_SURE regardless of threshold change
    _write_synthetic_csv(
        tmp_path / "hindol.csv",
        start=date(2025, 6, 1),
        days=200,
        price_fn=lambda i, _d: 1000.0 * (1.005**i),
    )
    incomplete = client.post(
        "/advise",
        json={"mandi": "Hindol", "storage": "cold", "quantity_qtl": 10},
    )
    assert incomplete.status_code == 200
    assert incomplete.json()["decision"] == "NOT_SURE"
    assert incomplete.json()["ranges"] == []


def test_api_contract_endpoints_and_cors_fallback_port(synthetic_client) -> None:
    client, _ = synthetic_client

    cors_5174 = client.get("/mandis", headers={"Origin": "http://localhost:5174"})
    assert cors_5174.headers.get("access-control-allow-origin") == "http://localhost:5174"

    mandis_resp = client.get("/api/mandis")
    assert mandis_resp.status_code == 200
    mandis_list = mandis_resp.json()
    assert len(mandis_list) == 2
    assert any(m["id"] == "hindol" and m["name_en"] == "Hindol" for m in mandis_list)

    forecast_resp = client.get("/api/forecast", params={"mandi": "hindol", "crop": "potato"})
    assert forecast_resp.status_code == 200
    forecast_body = forecast_resp.json()
    assert forecast_body["data_source"] == "agmarknet"
    assert len(forecast_body["history"]) <= 90
    assert len(forecast_body["forecast"]) == 15

    advice_resp = client.post(
        "/api/advice",
        json={
            "mandi": "hindol",
            "crop": "potato",
            "offer": 1400,
            "quantity": 10,
            "storage_id": "cold",
            "storage_cost": 4,
            "transport_cost": 10,
        },
    )
    assert advice_resp.status_code == 200
    advice_body = advice_resp.json()
    assert advice_body["verdict"] in {"HOLD", "SELL_NOW", "NO_CLEAR_EDGE"}
    assert "best_day" in advice_body

    rel_resp = client.get("/api/reliability", params={"mandi": "hindol", "crop": "potato"})
    assert rel_resp.status_code == 200
    rel_body = rel_resp.json()
    assert [h["days"] for h in rel_body["horizons"]] == [7, 14]
    assert rel_body["method"] == "rolling_origin_backtest"


def test_outlook_accepts_datetime_as_of(synthetic_client) -> None:
    from backend import outlook

    _, tmp_path = synthetic_client
    df = outlook.load_mandi_prices("hindol", clean_dir=tmp_path)
    status = outlook.inspect_price_window(df, as_of=datetime(2026, 3, 25, 14, 30))
    assert status["has_data"] is True
    assert status["as_of"] == date(2026, 3, 25)
