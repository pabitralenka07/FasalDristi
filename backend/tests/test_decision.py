"""Synthetic unit tests for backend.decision rules and assumptions."""

from __future__ import annotations

from datetime import date, timedelta

import pandas as pd

from backend.decision import advise


def _make_daily_series(
    start: date,
    days: int,
    price_fn,
) -> pd.DataFrame:
    rows = []
    for i in range(days):
        d = start + timedelta(days=i)
        rows.append({"date": d.isoformat(), "modal_price": price_fn(i)})
    return pd.DataFrame(rows)


def test_sell_when_no_storage() -> None:
    df = _make_daily_series(date(2024, 1, 1), 800, lambda i: 1000.0 + i * 2.0)
    res = advise(
        mandi="hindol",
        quantity_qtl=10.0,
        storage="none",
        transport_per_qtl=20.0,
        as_of="2026-03-10",
        df=df,
    )
    assert res["decision"] == "SELL"
    assert res["days"] == 0
    assert res["hold_total_low"] is None
    assert res["sell_now_total"] == round((res["latest_price"] - 20.0) * 10.0)
    assert "forecast" not in res["reason"].lower()
    assert "prediction" not in res["reason"].lower()


def test_not_sure_for_missing_data() -> None:
    empty_df = pd.DataFrame(columns=["date", "modal_price"])
    res = advise(mandi="hindol", storage="cold", as_of="2026-03-10", df=empty_df)
    assert res["decision"] == "NOT_SURE"
    assert res["latest_price"] is None
    assert res["data_date"] is None
    assert res["ranges"] == []


def test_not_sure_for_stale_data() -> None:
    # History spans > 2 years, ending on 2026-03-01, while as_of is 2026-03-06 (5 days stale > 3)
    df = _make_daily_series(date(2024, 1, 1), 791, lambda i: 1200.0 + i)
    last_recorded = date.fromisoformat(df["date"].iloc[-1])
    stale_as_of = (last_recorded + timedelta(days=4)).isoformat()

    res = advise(mandi="hindol", storage="cold", as_of=stale_as_of, df=df)
    assert res["decision"] == "NOT_SURE"
    assert res["data_date"] == last_recorded.isoformat()
    assert res["ranges"] == []


def test_not_sure_for_under_2_years_of_history() -> None:
    # 700 days (< 730 days) up to as_of
    df = _make_daily_series(date(2024, 4, 1), 700, lambda i: 1100.0 + i)
    last_date = df["date"].iloc[-1]
    res = advise(mandi="hindol", storage="cold", as_of=last_date, df=df)
    assert res["decision"] == "NOT_SURE"
    assert res["ranges"] == []


def test_hold_on_steadily_rising_series() -> None:
    # +0.5% per day -> +3.5% over 7d, +7.2% over 14d (100% of pairs beat ~3% break-even!)
    df = _make_daily_series(date(2024, 1, 1), 800, lambda i: 1000.0 * (1.005**i))
    as_of = df["date"].iloc[-1]

    res = advise(
        mandi="hindol",
        quantity_qtl=10.0,
        storage="cold",
        rent_per_qtl_week=10.0,
        transport_per_qtl=0.0,
        as_of=as_of,
        df=df,
    )
    assert res["decision"] == "HOLD"
    assert res["beat_cost_pct"] >= 30.0
    assert res["days"] in (7, 14)
    assert res["hold_total_low"] is not None
    for item in res["ranges"]:
        assert item["mid"] == res["latest_price"]
    assert res["assumptions"]["hold_threshold_pct"] == {
        "value": 30.0,
        "label": "assumption, not confirmed",
    }
    assert res["assumptions"]["sell_threshold_pct"] == {
        "value": 20.0,
        "label": "assumption, not confirmed",
    }


def test_decision_thresholds_30_hold_20_sell() -> None:
    # 20-day cycle over 800 days: k spike days at 1200.0 vs 1000.0 give ~ (k / 20) = 5*k %
    # of periods with +20% gain (> ~3.3% cold-storage break-even).
    def cycle_df(spike_days: int) -> pd.DataFrame:
        return _make_daily_series(
            date(2024, 1, 1),
            800,
            lambda i: 1200.0 if (i % 20) < spike_days else 1000.0,
        )

    # p ~ 35% (>= 30%) -> HOLD
    df_hold = cycle_df(7)
    res_hold = advise(
        mandi="hindol",
        quantity_qtl=10.0,
        storage="cold",
        rent_per_qtl_week=10.0,
        transport_per_qtl=0.0,
        as_of=df_hold["date"].iloc[-1],
        df=df_hold,
    )
    assert res_hold["decision"] == "HOLD"
    assert res_hold["beat_cost_pct"] >= 30.0

    # p ~ 25% (20% <= p < 30%) -> NOT_SURE
    df_mixed = cycle_df(5)
    res_mixed = advise(
        mandi="hindol",
        quantity_qtl=10.0,
        storage="cold",
        rent_per_qtl_week=10.0,
        transport_per_qtl=0.0,
        as_of=df_mixed["date"].iloc[-1],
        df=df_mixed,
    )
    assert res_mixed["decision"] == "NOT_SURE"
    assert 20.0 <= res_mixed["beat_cost_pct"] < 30.0

    # p ~ 15% (< 20%) -> SELL
    df_sell = cycle_df(3)
    res_sell = advise(
        mandi="hindol",
        quantity_qtl=10.0,
        storage="cold",
        rent_per_qtl_week=10.0,
        transport_per_qtl=0.0,
        as_of=df_sell["date"].iloc[-1],
        df=df_sell,
    )
    assert res_sell["decision"] == "SELL"
    assert res_sell["beat_cost_pct"] < 20.0


def test_sell_on_flat_series() -> None:
    # Constant price -> 0% of past periods beat positive holding cost -> p = 0% < 20% -> SELL
    df = _make_daily_series(date(2024, 1, 1), 800, lambda _i: 1500.0)
    as_of = df["date"].iloc[-1]

    res = advise(
        mandi="hindol",
        quantity_qtl=10.0,
        storage="cold",
        rent_per_qtl_week=10.0,
        transport_per_qtl=0.0,
        as_of=as_of,
        df=df,
    )
    assert res["decision"] == "SELL"
    assert res["beat_cost_pct"] == 0.0
    assert res["break_even_pct"] == 3.3


def test_time_travel_decision_unchanged_when_future_altered() -> None:
    df = _make_daily_series(date(2024, 1, 1), 850, lambda i: 1000.0 * (1.004**i))
    as_of = "2026-02-01"

    before = advise(
        mandi="hindol",
        quantity_qtl=10.0,
        storage="cold",
        rent_per_qtl_week=10.0,
        transport_per_qtl=0.0,
        as_of=as_of,
        df=df,
    )

    altered = df.copy()
    mask = pd.to_datetime(altered["date"]).dt.date > date.fromisoformat(as_of)
    altered.loc[mask, "modal_price"] = 1.0

    after = advise(
        mandi="hindol",
        quantity_qtl=10.0,
        storage="cold",
        rent_per_qtl_week=10.0,
        transport_per_qtl=0.0,
        as_of=as_of,
        df=altered,
    )

    assert before == after


def test_exact_break_even_change_does_not_count_as_beating_cost() -> None:
    # Constant +5% jump every 7 days on alternate blocks, or exact 1.7% vs 5.0%:
    # With home storage (5% spoilage over 7d, 12% over 14d, rent=0, transport=0):
    # If every 7-day and 14-day change is literally 0% or exactly 5% (0.05),
    # chg > b + 1e-9 is False for chg == 0.05 (so beat_cost_pct == 0.0, not > 0).
    start = date(2024, 1, 1)
    # Linear price stepping +5% over 7 days? Easier: repeat 1000 -> 1050 pattern every 7 days?
    # Better: exponential growth where 7-day factor = 1.05 -> daily factor = 1.05**(1/7)
    # Then 7-day change = 0.05 (exact break-even for 7d home!), 14-day change = 1.1025 - 1 = 0.1025 (< 0.12 for 14d home!)
    daily_factor = 1.05 ** (1.0 / 7.0)
    df = _make_daily_series(start, 800, lambda i: 1000.0 * (daily_factor**i))
    as_of = df["date"].iloc[-1]

    res = advise(
        mandi="hindol",
        quantity_qtl=10.0,
        storage="home",
        as_of=as_of,
        df=df,
    )
    assert res["decision"] == "SELL"
    r7 = next(r for r in res["ranges"] if r["days"] == 7)
    assert r7["break_even_pct"] == 5.0
    assert r7["beat_cost_pct"] == 0.0

