"""Synthetic unit tests for backend.outlook price pairs and empirical bands."""

from __future__ import annotations

from datetime import date, timedelta

import pandas as pd
import pytest

from backend.outlook import compute_empirical_ranges, compute_price_pair_changes


def _make_daily_series(
    start: date,
    days: int,
    price_fn,
    skip_dates: set[date] | None = None,
) -> pd.DataFrame:
    skip = skip_dates or set()
    rows = []
    for i in range(days):
        d = start + timedelta(days=i)
        if d in skip:
            continue
        rows.append({"date": d.isoformat(), "modal_price": price_fn(i, d)})
    return pd.DataFrame(rows)


def test_mid_equals_latest_price() -> None:
    df = _make_daily_series(
        date(2024, 1, 1),
        800,
        lambda i, _d: 1000.0 + (i % 10) * 15.0,
    )
    as_of = date(2026, 3, 10)
    status, ranges = compute_empirical_ranges(df, as_of=as_of)

    assert status["has_data"] is True
    assert status["latest_price"] is not None
    assert ranges[7]["mid"] == round(status["latest_price"], 2)
    assert ranges[14]["mid"] == round(status["latest_price"], 2)


def test_missing_target_day_pair_is_skipped() -> None:
    # Day 0 = 1000, Day 7 = missing, Day 8 = 1200.
    # For h=7 and as_of=Day 8:
    # - Pair ending on Day 7 is skipped because Day 7 is missing.
    # - Pair ending on Day 8 uses Day 1 (Day 8 - 7): Day 1 is missing, but Day 0 is 1 day prior (<= 3 days),
    #   so change is (1200 - 1000) / 1000 = +0.20.
    df = pd.DataFrame(
        [
            {"date": "2026-01-01", "modal_price": 1000.0},
            {"date": "2026-01-09", "modal_price": 1200.0},
        ]
    )
    changes = compute_price_pair_changes(df, horizon=7, as_of="2026-01-09")
    assert len(changes) == 1
    assert changes[0] == pytest.approx(0.20)

    # If Day 9 is missing and Day 8 is missing, 0 pairs exist (no gap-filling).
    df_missing_end = pd.DataFrame(
        [
            {"date": "2026-01-01", "modal_price": 1000.0},
            {"date": "2026-01-07", "modal_price": 1100.0},
        ]
    )
    assert compute_price_pair_changes(df_missing_end, horizon=7, as_of="2026-01-08") == []


def test_price_at_t_never_older_than_3_days() -> None:
    # Start price on 2026-01-01; end price on 2026-01-12.
    # For end_date = 2026-01-12 and h = 7 -> t = 2026-01-05 (4 days after 2026-01-01 > 3 days) -> skipped!
    df_too_old = pd.DataFrame(
        [
            {"date": "2026-01-01", "modal_price": 1000.0},
            {"date": "2026-01-12", "modal_price": 1300.0},
        ]
    )
    assert compute_price_pair_changes(df_too_old, horizon=7, as_of="2026-01-12") == []

    # End price on 2026-01-11 -> t = 2026-01-04 (exactly 3 days after 2026-01-01 <= 3 days) -> valid!
    df_within_3 = pd.DataFrame(
        [
            {"date": "2026-01-01", "modal_price": 1000.0},
            {"date": "2026-01-11", "modal_price": 1300.0},
        ]
    )
    changes = compute_price_pair_changes(df_within_3, horizon=7, as_of="2026-01-11")
    assert len(changes) == 1
    assert changes[0] == pytest.approx(0.30)


def test_time_travel_ignores_future_rows() -> None:
    base_df = _make_daily_series(
        date(2024, 1, 1),
        800,
        lambda i, _d: 1200.0 + (i % 14) * 10.0,
    )
    as_of = "2025-09-01"
    status_before, ranges_before = compute_empirical_ranges(base_df, as_of=as_of)

    altered_df = base_df.copy()
    mask = pd.to_datetime(altered_df["date"]).dt.date > date.fromisoformat(as_of)
    altered_df.loc[mask, "modal_price"] = 9999.0

    status_after, ranges_after = compute_empirical_ranges(altered_df, as_of=as_of)

    assert status_before == status_after
    assert ranges_before == ranges_after
