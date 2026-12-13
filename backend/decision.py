"""Empirical hold-or-sell decision rules for potato mandi stock.

Implements Section 7 of architecture.md using past price-change bands and
break-even cost shares without any trained model.
"""

from __future__ import annotations

from datetime import date
from pathlib import Path
from typing import Any

import pandas as pd

from backend import config, outlook

BREAK_EVEN_TOLERANCE = 1e-9


def _build_assumptions(
    storage: str,
    effective_rent: float,
    transport_per_qtl: float,
) -> dict[str, dict[str, Any]]:
    spoilage_map = config.SPOILAGE_RATES.get(storage, config.SPOILAGE_RATES["cold"])
    return {
        "spoilage_7d_pct": {
            "value": round(spoilage_map[7] * 100.0, 1),
            "label": "assumption, not confirmed",
        },
        "spoilage_14d_pct": {
            "value": round(spoilage_map[14] * 100.0, 1),
            "label": "assumption, not confirmed",
        },
        "rent_per_qtl_week": {
            "value": round(effective_rent, 2),
            "label": "assumption, not confirmed",
        },
        "transport_per_qtl": {
            "value": round(transport_per_qtl, 2),
            "label": "assumption, not confirmed",
        },
        "hold_threshold_pct": {
            "value": config.HOLD_THRESHOLD_PCT,
            "label": "assumption, not confirmed",
        },
        "sell_threshold_pct": {
            "value": config.SELL_THRESHOLD_PCT,
            "label": "assumption, not confirmed",
        },
    }


def advise(
    mandi: str = "hindol",
    quantity_qtl: float = 10.0,
    storage: str = "cold",
    rent_per_qtl_week: float | None = None,
    transport_per_qtl: float = config.DEFAULT_TRANSPORT_PER_QTL,
    as_of: date | str | None = None,
    df: pd.DataFrame | None = None,
    clean_dir: Path | None = None,
) -> dict[str, Any]:
    """Evaluate SELL / HOLD / NOT_SURE from cleaned price data and holding costs."""
    storage_key = storage.strip().lower()
    if storage_key not in config.SPOILAGE_RATES:
        raise ValueError(f"Invalid storage type: {storage}")
    if quantity_qtl <= 0:
        raise ValueError("quantity_qtl must be positive")
    if transport_per_qtl < 0:
        raise ValueError("transport_per_qtl cannot be negative")

    if storage_key == "cold":
        effective_rent = (
            config.DEFAULT_COLD_RENT_PER_QTL_WEEK
            if rent_per_qtl_week is None
            else float(rent_per_qtl_week)
        )
    else:
        effective_rent = config.HOME_STORAGE_RENT_PER_QTL_WEEK

    if effective_rent < 0:
        raise ValueError("rent_per_qtl_week cannot be negative")

    assumptions = _build_assumptions(storage_key, effective_rent, float(transport_per_qtl))

    frame = (
        df
        if df is not None
        else outlook.load_mandi_prices(mandi=mandi, clean_dir=clean_dir)
    )
    status, horizon_map = outlook.compute_empirical_ranges(frame, as_of=as_of)

    latest_price: float | None = (
        round(status["latest_price"], 2) if status["latest_price"] is not None else None
    )
    data_date: str | None = (
        status["data_date"].isoformat() if status["data_date"] is not None else None
    )
    sell_now_total: int | None = (
        round((latest_price - transport_per_qtl) * quantity_qtl)
        if latest_price is not None
        else None
    )

    # Rule 1: Data missing, OR latest price > 3 days old, OR under 2 years of history -> NOT_SURE
    if (
        not status["has_data"]
        or latest_price is None
        or status["staleness_days"] is None
        or status["staleness_days"] > config.STALENESS_LIMIT_DAYS
        or status["history_days"] < config.MIN_HISTORY_DAYS
    ):
        if not status["has_data"] or latest_price is None:
            reason = "Price data is missing for this mandi or date."
        elif status["staleness_days"] is not None and status["staleness_days"] > config.STALENESS_LIMIT_DAYS:
            reason = (
                f"Latest recorded price ({data_date}) is {status['staleness_days']} days old "
                f"(limit is {config.STALENESS_LIMIT_DAYS} days)."
            )
        else:
            reason = (
                f"Only {status['history_days']} days of history available before {status['as_of']} "
                f"(need at least {config.MIN_HISTORY_DAYS} days)."
            )

        return {
            "decision": "NOT_SURE",
            "reason": reason,
            "days": 0,
            "latest_price": latest_price,
            "data_date": data_date,
            "break_even_pct": None,
            "beat_cost_pct": None,
            "ranges": [],
            "sell_now_total": sell_now_total,
            "hold_total_low": None,
            "assumptions": assumptions,
        }

    # Rule 2: No storage -> SELL
    if storage_key == "none":
        ranges_no_storage = [
            {
                "days": h,
                "low": horizon_map[h]["low"],
                "mid": horizon_map[h]["mid"],
                "high": horizon_map[h]["high"],
                "break_even_pct": None,
                "beat_cost_pct": None,
            }
            for h in config.HORIZONS
            if h in horizon_map
        ]
        return {
            "decision": "SELL",
            "reason": "No storage selected; selling at the latest price avoids spoilage.",
            "days": 0,
            "latest_price": latest_price,
            "data_date": data_date,
            "break_even_pct": None,
            "beat_cost_pct": None,
            "ranges": ranges_no_storage,
            "sell_now_total": sell_now_total,
            "hold_total_low": None,
            "assumptions": assumptions,
        }

    # Rule 3: Compute b (break-even rise) and p (beat-cost share) for h = 7 and 14
    evaluated: list[dict[str, Any]] = []
    for h in config.HORIZONS:
        if h not in horizon_map:
            continue
        info = horizon_map[h]
        changes = info["changes"]
        if not changes:
            continue

        spoil = config.SPOILAGE_RATES[storage_key][h]
        b = spoil + (effective_rent * (h / 7.0) + float(transport_per_qtl)) / latest_price
        p = sum(1 for chg in changes if chg > b + BREAK_EVEN_TOLERANCE) / len(changes)
        p_pct_raw = p * 100.0

        evaluated.append(
            {
                "days": h,
                "low": info["low"],
                "mid": info["mid"],
                "high": info["high"],
                "break_even_pct": round(b * 100.0, 1),
                "beat_cost_pct": round(p_pct_raw, 1),
                "_p_raw": p_pct_raw,
            }
        )

    if not evaluated:
        return {
            "decision": "NOT_SURE",
            "reason": "Not enough valid historical price pairs to estimate likely price movements.",
            "days": 0,
            "latest_price": latest_price,
            "data_date": data_date,
            "break_even_pct": None,
            "beat_cost_pct": None,
            "ranges": [],
            "sell_now_total": sell_now_total,
            "hold_total_low": None,
            "assumptions": assumptions,
        }

    hold_candidates = [
        item for item in evaluated if item["_p_raw"] >= config.HOLD_THRESHOLD_PCT
    ]
    if hold_candidates:
        decision = "HOLD"
        chosen = max(hold_candidates, key=lambda item: (item["_p_raw"], item["days"]))
    elif all(item["_p_raw"] < config.SELL_THRESHOLD_PCT for item in evaluated):
        decision = "SELL"
        chosen = max(evaluated, key=lambda item: (item["_p_raw"], item["days"]))
    else:
        decision = "NOT_SURE"
        chosen = max(evaluated, key=lambda item: (item["_p_raw"], item["days"]))

    chosen_h = int(chosen["days"])
    spoil_chosen = config.SPOILAGE_RATES[storage_key][chosen_h]
    hold_net_per_qtl = (
        float(chosen["low"]) * (1.0 - spoil_chosen)
        - effective_rent * (chosen_h / 7.0)
        - float(transport_per_qtl)
    )
    hold_total_low = round(hold_net_per_qtl * quantity_qtl)

    public_ranges = [
        {
            "days": item["days"],
            "low": item["low"],
            "mid": item["mid"],
            "high": item["high"],
            "break_even_pct": item["break_even_pct"],
            "beat_cost_pct": item["beat_cost_pct"],
        }
        for item in evaluated
    ]

    reason = (
        f"Price needed to rise {chosen['break_even_pct']}% to cover costs, "
        f"which happened in {chosen['beat_cost_pct']}% of past {chosen_h}-day periods."
    )

    return {
        "decision": decision,
        "reason": reason,
        "days": chosen_h,
        "latest_price": latest_price,
        "data_date": data_date,
        "break_even_pct": chosen["break_even_pct"],
        "beat_cost_pct": chosen["beat_cost_pct"],
        "ranges": public_ranges,
        "sell_now_total": sell_now_total,
        "hold_total_low": hold_total_low,
        "assumptions": assumptions,
    }
