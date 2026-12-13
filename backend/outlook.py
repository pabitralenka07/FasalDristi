"""Empirical price-change outlook loader and price-pair calculator.

Reads cleaned CSVs from backend/data/clean/<mandi>.csv with pandas.
Never fills, interpolates, or invents missing days.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta
from pathlib import Path
from typing import TypedDict

import numpy as np
import pandas as pd

from backend import config


class PriceWindowStatus(TypedDict):
    as_of: date | None
    first_date: date | None
    data_date: date | None
    latest_price: float | None
    staleness_days: int | None
    history_days: int
    has_data: bool


class HorizonChanges(TypedDict):
    days: int
    changes: list[float]
    low: float
    mid: float
    high: float


def _parse_as_of(as_of: date | datetime | str | None) -> date | None:
    if as_of is None:
        return None
    if isinstance(as_of, datetime):
        return as_of.date()
    if isinstance(as_of, date):
        return as_of
    return date.fromisoformat(str(as_of).strip())


def load_mandi_prices(
    mandi: str,
    clean_dir: Path | None = None,
) -> pd.DataFrame:
    """Load cleaned daily prices for a mandi as a sorted DataFrame.

    Columns returned: date (datetime.date), modal_price (float).
    Missing market days remain absent.
    """
    mandi_key = mandi.strip().lower()
    if mandi_key not in config.MANDIS:
        raise ValueError(f"Unsupported mandi: {mandi}")

    base_dir = clean_dir if clean_dir is not None else config.CLEAN_DATA_DIR
    csv_path = base_dir / f"{mandi_key}.csv"
    if not csv_path.exists():
        return pd.DataFrame(columns=["date", "modal_price"])

    df = pd.read_csv(csv_path)
    if df.empty or "date" not in df.columns or "modal_price" not in df.columns:
        return pd.DataFrame(columns=["date", "modal_price"])

    df = df.copy()
    df["date"] = pd.to_datetime(df["date"], errors="coerce").dt.date
    df["modal_price"] = pd.to_numeric(df["modal_price"], errors="coerce")
    df = df.dropna(subset=["date", "modal_price"])
    df = df[df["modal_price"] > 0]
    df = df.sort_values("date").drop_duplicates(subset=["date"], keep="last")
    return df[["date", "modal_price"]].reset_index(drop=True)


def normalize_price_frame(df: pd.DataFrame) -> pd.DataFrame:
    """Normalize an in-memory DataFrame to sorted (date, modal_price) rows."""
    if df.empty or "date" not in df.columns or "modal_price" not in df.columns:
        return pd.DataFrame(columns=["date", "modal_price"])

    clean = df.copy()
    clean["date"] = pd.to_datetime(clean["date"], errors="coerce").dt.date
    clean["modal_price"] = pd.to_numeric(clean["modal_price"], errors="coerce")
    clean = clean.dropna(subset=["date", "modal_price"])
    clean = clean[clean["modal_price"] > 0]
    clean = clean.sort_values("date").drop_duplicates(subset=["date"], keep="last")
    return clean[["date", "modal_price"]].reset_index(drop=True)


def inspect_price_window(
    df: pd.DataFrame,
    as_of: date | str | None = None,
) -> PriceWindowStatus:
    """Inspect latest recorded price, staleness, and history length up to as_of."""
    norm = normalize_price_frame(df)
    target_as_of = _parse_as_of(as_of)

    if norm.empty:
        return {
            "as_of": target_as_of,
            "first_date": None,
            "data_date": None,
            "latest_price": None,
            "staleness_days": None,
            "history_days": 0,
            "has_data": False,
        }

    if target_as_of is None:
        target_as_of = norm["date"].max()

    visible = norm[norm["date"] <= target_as_of]
    if visible.empty:
        return {
            "as_of": target_as_of,
            "first_date": None,
            "data_date": None,
            "latest_price": None,
            "staleness_days": None,
            "history_days": 0,
            "has_data": False,
        }

    first_date: date = visible["date"].iloc[0]
    data_date: date = visible["date"].iloc[-1]
    latest_price = float(visible["modal_price"].iloc[-1])
    staleness_days = (target_as_of - data_date).days
    history_days = (data_date - first_date).days

    return {
        "as_of": target_as_of,
        "first_date": first_date,
        "data_date": data_date,
        "latest_price": latest_price,
        "staleness_days": staleness_days,
        "history_days": history_days,
        "has_data": True,
    }


def compute_price_pair_changes(
    df: pd.DataFrame,
    horizon: int,
    as_of: date | str | None = None,
    lookback_days: int = config.PAIR_LOOKBACK_DAYS,
) -> list[float]:
    """Compute historical h-day fractional price changes following the Price pairs rule.

    - Only rows with date <= as_of are visible.
    - Price at day t = latest recorded price within lookback_days (3 days) up to t.
    - Price at t + h must be recorded on the exact calendar day t + h, else skip.
    - Only pairs with t + h <= as_of are included. Gaps are never filled.
    """
    norm = normalize_price_frame(df)
    if norm.empty or horizon <= 0:
        return []

    target_as_of = _parse_as_of(as_of) or norm["date"].max()
    visible = norm[norm["date"] <= target_as_of]
    if visible.empty:
        return []

    price_by_date: dict[date, float] = {
        row_date: float(row_price)
        for row_date, row_price in zip(visible["date"], visible["modal_price"])
    }

    changes: list[float] = []
    for end_date, end_price in price_by_date.items():
        day_t = end_date - timedelta(days=horizon)
        start_price: float | None = None
        for offset in range(0, lookback_days + 1):
            candidate = day_t - timedelta(days=offset)
            if candidate in price_by_date:
                start_price = price_by_date[candidate]
                break

        if start_price is not None and start_price > 0:
            changes.append((end_price - start_price) / start_price)

    return changes


def compute_empirical_ranges(
    df: pd.DataFrame,
    as_of: date | str | None = None,
    horizons: tuple[int, ...] = config.HORIZONS,
) -> tuple[PriceWindowStatus, dict[int, HorizonChanges]]:
    """Compute empirical 10th-90th percentile ranges centered on latest_price."""
    status = inspect_price_window(df, as_of=as_of)
    if not status["has_data"] or status["latest_price"] is None or status["as_of"] is None:
        return status, {}

    latest_price = status["latest_price"]
    target_as_of = status["as_of"]
    results: dict[int, HorizonChanges] = {}

    for h in horizons:
        changes = compute_price_pair_changes(df, horizon=h, as_of=target_as_of)
        if not changes:
            continue
        p10 = float(np.percentile(changes, config.LOW_PERCENTILE))
        p90 = float(np.percentile(changes, config.HIGH_PERCENTILE))
        results[h] = {
            "days": h,
            "changes": changes,
            "low": round(latest_price * (1.0 + p10), 2),
            "mid": round(latest_price, 2),
            "high": round(latest_price * (1.0 + p90), 2),
        }

    return status, results
