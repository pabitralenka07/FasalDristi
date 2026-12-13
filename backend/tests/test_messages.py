"""Unit tests for fixed English and Odia message templates in backend.messages."""

from __future__ import annotations

from backend.messages import build_messages


def test_messages_use_dd_mm_yyyy_and_omit_matra() -> None:
    cases = [
        (
            "none",
            {
                "decision": "SELL",
                "days": 0,
                "latest_price": 1500.0,
                "data_date": "2026-12-12",
                "break_even_pct": None,
                "beat_cost_pct": None,
                "ranges": [{"days": 14, "low": 1323.53, "mid": 1500.0, "high": 1714.29}],
            },
        ),
        (
            "cold",
            {
                "decision": "SELL",
                "days": 14,
                "latest_price": 1500.0,
                "data_date": "2026-12-12",
                "break_even_pct": 3.3,
                "beat_cost_pct": 32.9,
                "ranges": [{"days": 14, "low": 1323.53, "mid": 1500.0, "high": 1714.29}],
            },
        ),
        (
            "cold",
            {
                "decision": "HOLD",
                "days": 14,
                "latest_price": 1500.0,
                "data_date": "2026-12-12",
                "break_even_pct": 3.3,
                "beat_cost_pct": 54.0,
                "ranges": [{"days": 14, "low": 1420.0, "mid": 1500.0, "high": 1780.0}],
            },
        ),
        (
            "cold",
            {
                "decision": "NOT_SURE",
                "days": 14,
                "latest_price": 1700.0,
                "data_date": "2025-06-14",
                "break_even_pct": 3.2,
                "beat_cost_pct": 35.2,
                "ranges": [{"days": 14, "low": 1468.18, "mid": 1700.0, "high": 1942.86}],
            },
        ),
        (
            "cold",
            {
                "decision": "NOT_SURE",
                "days": 0,
                "latest_price": 1700.0,
                "data_date": "2025-06-14",
                "break_even_pct": None,
                "beat_cost_pct": None,
                "ranges": [],
            },
        ),
    ]

    for storage, result in cases:
        msg_en, msg_or = build_messages("hindol", storage, result, unit="qtl")
        expected_date = "14-06-2025" if result["data_date"] == "2025-06-14" else "12-12-2026"
        assert expected_date in msg_en
        assert expected_date in msg_or
        assert "ମାତ୍ର" not in msg_or
        assert "forecast" not in msg_en.lower()
        assert "prediction" not in msg_en.lower()


def test_messages_kg_unit_formats_two_decimals() -> None:
    result = {
        "decision": "SELL",
        "days": 14,
        "latest_price": 1500.0,
        "data_date": "2026-12-12",
        "break_even_pct": 3.3,
        "beat_cost_pct": 32.9,
        "ranges": [{"days": 14, "low": 1350.0, "mid": 1500.0, "high": 1710.0}],
    }
    msg_en, msg_or = build_messages("udala", "cold", result, unit="kg")
    assert "₹15.00 per kg" in msg_en
    assert "₹13.50 to ₹17.10 per kg" in msg_en
    assert "କିଗ୍ରା ପିଛା ₹15.00" in msg_or
    assert "₹13.50 ରୁ ₹17.10" in msg_or
    assert "12-12-2026" in msg_en
    assert "12-12-2026" in msg_or
    assert "ମାତ୍ର" not in msg_or
