"""Experiment: 30, 60, and 90 day cold-storage holding on Hindol and Udala data.

Experiment only. Does NOT modify app code, backend rules, or thresholds.

Design & strict causality rules:
1. Reads only cleaned CSVs in backend/data/clean/ (hindol.csv, udala.csv).
   Missing days remain gaps; prices are never filled or interpolated.
2. Price pair at decision day t and horizon h in {30, 60, 90}:
   - Entry price P_t: latest recorded modal price within 3 days up to t.
   - Exit price P_{t+h}: recorded modal price on exact date t + h (else skipped).
3. Cold storage cost assumptions (extrapolated from backend/config.py):
   - Baseline (config.py rate): spoilage 1.0% per 7d, rent Rs 10/qtl/week, extra cost Rs 0/qtl.
   - Lower cost: spoilage 0.5% per 7d, rent Rs 7/qtl/week, extra cost Rs 0/qtl.
   - Higher cost: spoilage 1.5% per 7d, rent Rs 15/qtl/week, extra cost Rs 50/qtl.
   Spoilage and rent apply over the entire holding period h:
     rent_total = rent_per_week * (h / 7)
     spoilage_total = spoilage_per_7d * (h / 7)
     net_gain_rs = P_{t+h} * (1 - spoilage_total) - rent_total - extra_cost - P_t
4. Rule chosen using ONLY pre-2025 data (pairs with end date < 2025-01-01):
   Pre-2025 exploration showed positive seasonal returns concentrated in specific
   months (notably Feb-Mar harvest and Jan for 60d/90d), while Jul-Dec were negative.
   Chosen causal rule (fixed before inspecting 2025-2026):
   On decision day t, look ONLY at past completed pairs (t', t' + h) in the same
   calendar month as t with t' + h <= t. Say HOLD if there are >= 20 past same-month
   pairs and the beat-cost share (net_gain_rs > 0) is >= 60.0%. For the combined
   30/60/90 selector, pick the horizon with the highest same-month beat-cost share
   among those >= 60.0% (tie-breaking on shorter horizon).
5. Tested once out-of-sample on 2025-01-01 .. 2026-12-12 without future prices.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, timedelta

import numpy as np
import pandas as pd

from backend.outlook import load_mandi_prices

MANDIS = ("hindol", "udala")
HORIZONS = (30, 60, 90)
TEST_START = date(2025, 1, 1)

# Chosen purely on pre-2025 behavior; fixed before running on 2025-2026.
MIN_SAME_MONTH_PAIRS = 20
HOLD_BEAT_SHARE_THRESHOLD = 60.0  # percent


@dataclass(frozen=True)
class CostScenario:
    key: str
    label: str
    spoilage_per_7d: float
    rent_per_qtl_week: float
    extra_cold_cost_per_qtl: float

    def spoilage_for(self, horizon: int) -> float:
        return self.spoilage_per_7d * (horizon / 7.0)

    def rent_for(self, horizon: int) -> float:
        return self.rent_per_qtl_week * (horizon / 7.0)

    def net_gain_rs(self, p0: float, p1: float, horizon: int) -> float:
        spoil = self.spoilage_for(horizon)
        rent = self.rent_for(horizon)
        return p1 * (1.0 - spoil) - rent - self.extra_cold_cost_per_qtl - p0


SCENARIOS: tuple[CostScenario, ...] = (
    CostScenario(
        key="lower",
        label="Lower cost (0.5%/wk spoil, Rs 7/wk rent, Rs 0 extra)",
        spoilage_per_7d=0.005,
        rent_per_qtl_week=7.0,
        extra_cold_cost_per_qtl=0.0,
    ),
    CostScenario(
        key="baseline",
        label="Baseline (config.py rate: 1.0%/wk spoil, Rs 10/wk rent, Rs 0 extra)",
        spoilage_per_7d=0.01,
        rent_per_qtl_week=10.0,
        extra_cold_cost_per_qtl=0.0,
    ),
    CostScenario(
        key="higher",
        label="Higher cost (1.5%/wk spoil, Rs 15/wk rent, Rs 50/qtl extra)",
        spoilage_per_7d=0.015,
        rent_per_qtl_week=15.0,
        extra_cold_cost_per_qtl=50.0,
    ),
)

MONTH_NAMES = {
    1: "Jan",
    2: "Feb",
    3: "Mar",
    4: "Apr",
    5: "May",
    6: "Jun",
    7: "Jul",
    8: "Aug",
    9: "Sep",
    10: "Oct",
    11: "Nov",
    12: "Dec",
}


def build_pairs(price_map: dict[date, float], first_date: date, last_date: date, horizon: int) -> pd.DataFrame:
    """Build exact non-interpolated (entry_date, exit_date, p0, p1) pairs."""
    rows: list[dict[str, object]] = []
    cur = first_date
    while cur <= last_date:
        p0 = None
        for back in range(4):
            cand = cur - timedelta(days=back)
            if cand in price_map:
                p0 = price_map[cand]
                break
        exit_d = cur + timedelta(days=horizon)
        if p0 is not None and exit_d in price_map:
            rows.append(
                {
                    "entry_date": cur,
                    "exit_date": exit_d,
                    "year": cur.year,
                    "month": cur.month,
                    "p0": float(p0),
                    "p1": float(price_map[exit_d]),
                }
            )
        cur += timedelta(days=1)
    return pd.DataFrame(rows)


def evaluate_causal_rule_for_horizon(
    pairs: pd.DataFrame,
    scenario: CostScenario,
    horizon: int,
) -> pd.DataFrame:
    """Evaluate causal same-month rule on 2025-2026 days using ONLY pairs ending <= t."""
    if pairs.empty:
        return pd.DataFrame()

    df = pairs.copy()
    spoil = scenario.spoilage_for(horizon)
    rent = scenario.rent_for(horizon)
    extra = scenario.extra_cold_cost_per_qtl
    df["net_rs"] = df["p1"] * (1.0 - spoil) - rent - extra - df["p0"]
    df["net_pct"] = (df["net_rs"] / df["p0"]) * 100.0
    df["beat"] = df["net_rs"] > 0.0

    test_df = df[df["entry_date"] >= TEST_START].copy()
    if test_df.empty:
        return pd.DataFrame()

    hold_flags: list[bool] = []
    beat_shares: list[float] = []
    hist_counts: list[int] = []
    hist_seasons: list[int] = []

    for row in test_df.itertuples(index=False):
        hist = df[(df["month"] == row.month) & (df["exit_date"] <= row.entry_date)]
        n_hist = len(hist)
        seasons_hist = int(hist["year"].nunique()) if n_hist > 0 else 0
        if n_hist >= MIN_SAME_MONTH_PAIRS:
            share = float(hist["beat"].mean() * 100.0)
            is_hold = share >= HOLD_BEAT_SHARE_THRESHOLD
        else:
            share = float("nan")
            is_hold = False
        hold_flags.append(is_hold)
        beat_shares.append(share)
        hist_counts.append(n_hist)
        hist_seasons.append(seasons_hist)

    test_df["hold"] = hold_flags
    test_df["hist_beat_pct"] = beat_shares
    test_df["hist_pairs"] = hist_counts
    test_df["hist_seasons"] = hist_seasons
    return test_df


def summarize_slice(frame: pd.DataFrame, horizon_col: bool = False) -> str:
    if frame.empty:
        return "n=0"
    n_total = len(frame)
    held = frame[frame["hold"]]
    n_hold = len(held)
    hold_pct = (n_hold / n_total) * 100.0
    total_seasons = int(frame["year"].nunique())
    if n_hold == 0:
        return f"days={n_total} (seasons={total_seasons}), HOLD=0 (0.0%), avg_net=n/a, worst=n/a"
    avg_rs = float(held["net_rs"].mean())
    avg_pct = float(held["net_pct"].mean())
    worst_rs = float(held["net_rs"].min())
    worst_pct = float(held["net_pct"].min())
    hold_seasons = int(held["year"].nunique())
    yr_list = ",".join(str(y) for y in sorted(held["year"].unique()))
    extra = ""
    if horizon_col and "horizon" in held.columns:
        counts = held["horizon"].value_counts().sort_index().to_dict()
        extra = f", horizons={counts}"
    return (
        f"days={n_total}, HOLD={n_hold}/{n_total} ({hold_pct:.1f}%), "
        f"hold_seasons={hold_seasons} [{yr_list}], "
        f"avg_gain=Rs {avg_rs:+.0f}/qtl ({avg_pct:+.1f}%), "
        f"worst_loss=Rs {worst_rs:+.0f}/qtl ({worst_pct:+.1f}%){extra}"
    )


def print_cost_table() -> None:
    print("=== COLD STORAGE COST ASSUMPTIONS (30 / 60 / 90 DAYS) ===")
    print("Baseline follows backend/config.py (1.0% spoilage/7d, Rs 10/qtl/week rent, Rs 0 extra).")
    for sc in SCENARIOS:
        parts = []
        for h in HORIZONS:
            parts.append(
                f"{h}d: spoil={sc.spoilage_for(h)*100:.2f}%, rent=Rs {sc.rent_for(h):.2f}/qtl, extra=Rs {sc.extra_cold_cost_per_qtl:.0f}"
            )
        print(f"- {sc.label}\n    " + " | ".join(parts))
    print()


def main() -> None:
    print_cost_table()

    for mandi in MANDIS:
        df = load_mandi_prices(mandi)
        first_d = df["date"].min()
        last_d = df["date"].max()
        price_map = dict(zip(df["date"], df["modal_price"]))
        print(f"==================================================================")
        print(f"MANDI: {mandi.upper()} ({len(df)} recorded days, {first_d} .. {last_d})")
        print(f"==================================================================")

        pairs_by_h = {h: build_pairs(price_map, first_d, last_d, h) for h in HORIZONS}

        # 1. Pre-2025 training window summary (pairs ending before 2025-01-01)
        print("\n[Pre-2025 Training Summary: pairs ending < 2025-01-01, Baseline Cost]")
        base_sc = SCENARIOS[1]
        for h in HORIZONS:
            p_df = pairs_by_h[h]
            pre = p_df[p_df["exit_date"] < TEST_START].copy()
            pre["net_rs"] = pre.apply(lambda r: base_sc.net_gain_rs(r["p0"], r["p1"], h), axis=1)
            pre["net_pct"] = pre["net_rs"] / pre["p0"] * 100.0
            pre_seasons = int(pre["year"].nunique()) if not pre.empty else 0
            qualifying_months = []
            for m_num in range(1, 13):
                sub = pre[pre["month"] == m_num]
                if len(sub) >= MIN_SAME_MONTH_PAIRS and (sub["net_rs"] > 0).mean() * 100.0 >= HOLD_BEAT_SHARE_THRESHOLD:
                    qualifying_months.append(
                        f"{MONTH_NAMES[m_num]}({(sub['net_rs'] > 0).mean()*100:.0f}%, n={len(sub)}, yrs={sub['year'].nunique()})"
                    )
            print(
                f"  {h}d: pairs={len(pre)}, train_seasons={pre_seasons}, "
                f"mean_net=Rs {pre['net_rs'].mean():+.0f} ({pre['net_pct'].mean():+.1f}%), "
                f"months >=60% beat: {', '.join(qualifying_months) if qualifying_months else 'None'}"
            )

        # 2. Out-of-sample 2025-2026 evaluation by scenario & horizon
        for sc in SCENARIOS:
            print(f"\n--- TEST 2025-2026 | Scenario: {sc.label} ---")
            eval_by_h: dict[int, pd.DataFrame] = {}

            for h in HORIZONS:
                ev = evaluate_causal_rule_for_horizon(pairs_by_h[h], sc, h)
                eval_by_h[h] = ev
                print(f"  Horizon {h}d OVERALL: {summarize_slice(ev)}")
                # Show baseline unconditional always-HOLD too for comparison
                if not ev.empty:
                    uncond_avg_rs = float(ev["net_rs"].mean())
                    uncond_avg_pct = float(ev["net_pct"].mean())
                    uncond_worst_rs = float(ev["net_rs"].min())
                    print(
                        f"    (Always-HOLD {h}d ref: days={len(ev)}, seasons={ev['year'].nunique()}, "
                        f"avg=Rs {uncond_avg_rs:+.0f} ({uncond_avg_pct:+.1f}%), worst=Rs {uncond_worst_rs:+.0f})"
                    )

            # Combined selector: on each test day present in all available horizons, pick horizon with highest hist_beat_pct >= 60
            all_dates = sorted(
                set().union(*(ev["entry_date"].tolist() for ev in eval_by_h.values() if not ev.empty))
            )
            combined_rows = []
            indexed = {
                h: ev.set_index("entry_date") if not ev.empty else pd.DataFrame()
                for h, ev in eval_by_h.items()
            }
            for d in all_dates:
                candidates = []
                for h in HORIZONS:
                    idf = indexed[h]
                    if not idf.empty and d in idf.index:
                        r = idf.loc[d]
                        if bool(r["hold"]):
                            candidates.append((float(r["hist_beat_pct"]), -h, h, r))
                if candidates:
                    candidates.sort(reverse=True)
                    _, _, chosen_h, chosen_row = candidates[0]
                    combined_rows.append(
                        {
                            "entry_date": d,
                            "year": int(chosen_row["year"]),
                            "month": int(chosen_row["month"]),
                            "hold": True,
                            "horizon": chosen_h,
                            "net_rs": float(chosen_row["net_rs"]),
                            "net_pct": float(chosen_row["net_pct"]),
                        }
                    )
                else:
                    # Reference entry metadata when SELL
                    any_row = next(
                        indexed[h].loc[d] for h in HORIZONS if not indexed[h].empty and d in indexed[h].index
                    )
                    combined_rows.append(
                        {
                            "entry_date": d,
                            "year": int(any_row["year"]),
                            "month": int(any_row["month"]),
                            "hold": False,
                            "horizon": 0,
                            "net_rs": 0.0,
                            "net_pct": 0.0,
                        }
                    )
            comb_df = pd.DataFrame(combined_rows)
            print(f"  COMBINED (best qualifying horizon) OVERALL: {summarize_slice(comb_df, horizon_col=True)}")

            # Monthly breakdown for Baseline cost (and concise summary for others)
            if sc.key == "baseline":
                print("\n  [Monthly Breakdown on 2025-2026 — Baseline Cost]")
                for m_num in range(1, 13):
                    tag = " [HARVEST]" if m_num in (1, 2, 3) else ""
                    m_comb = comb_df[comb_df["month"] == m_num] if not comb_df.empty else pd.DataFrame()
                    print(f"    Month {m_num:02d} ({MONTH_NAMES[m_num]}){tag}: COMBINED -> {summarize_slice(m_comb, horizon_col=True)}")
                    for h in HORIZONS:
                        ev = eval_by_h[h]
                        m_ev = ev[ev["month"] == m_num] if not ev.empty else pd.DataFrame()
                        if m_ev.empty:
                            print(f"      {h}d: n=0 (too late in 2026 / missing exit dates)")
                        else:
                            held = m_ev[m_ev["hold"]]
                            hold_yrs = sorted(held["year"].unique().tolist()) if not held.empty else []
                            uncond_25 = m_ev[m_ev["year"] == 2025]["net_rs"].mean()
                            uncond_26 = m_ev[m_ev["year"] == 2026]["net_rs"].mean()
                            y25_str = f"2025:Rs {uncond_25:+.0f}" if pd.notna(uncond_25) else "2025:n/a"
                            y26_str = f"2026:Rs {uncond_26:+.0f}" if pd.notna(uncond_26) else "2026:n/a"
                            if held.empty:
                                print(
                                    f"      {h}d: HOLD=0/{len(m_ev)} | always-hold avg=Rs {m_ev['net_rs'].mean():+.0f} ({y25_str}, {y26_str})"
                                )
                            else:
                                print(
                                    f"      {h}d: HOLD={len(held)}/{len(m_ev)} ({len(held)/len(m_ev)*100:.0f}%), "
                                    f"hold_seasons={len(hold_yrs)} {hold_yrs}, "
                                    f"rule_avg=Rs {held['net_rs'].mean():+.0f} ({held['net_pct'].mean():+.1f}%), "
                                    f"worst=Rs {held['net_rs'].min():+.0f} | always-hold ({y25_str}, {y26_str})"
                                )


if __name__ == "__main__":
    main()
