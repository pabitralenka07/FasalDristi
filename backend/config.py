"""Configuration and holding-cost assumptions for Fasal Drishti."""

from __future__ import annotations

from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent
CLEAN_DATA_DIR = BACKEND_DIR / "data" / "clean"

MANDIS: dict[str, dict[str, str]] = {
    "hindol": {"id": "hindol", "name": "Hindol", "district": "Dhenkanal"},
    "udala": {"id": "udala", "name": "Udala", "district": "Mayurbhanj"},
}

HORIZONS: tuple[int, ...] = (7, 14)

# Data validity and price-pair limits
STALENESS_LIMIT_DAYS = 3
MIN_HISTORY_DAYS = 730  # 2 years of history
PAIR_LOOKBACK_DAYS = 3

# Empirical range percentiles
LOW_PERCENTILE = 10.0
HIGH_PERCENTILE = 90.0

# Spoilage rates over holding horizon h (days)
SPOILAGE_RATES: dict[str, dict[int, float]] = {
    "none": {7: 0.0, 14: 0.0},
    "home": {
        7: 0.05,   # ASSUMPTION, not confirmed
        14: 0.12,  # ASSUMPTION, not confirmed
    },
    "cold": {
        7: 0.01,   # ASSUMPTION, not confirmed
        14: 0.02,  # ASSUMPTION, not confirmed
    },
}

HOME_STORAGE_RENT_PER_QTL_WEEK = 0.0  # ASSUMPTION, not confirmed
DEFAULT_COLD_RENT_PER_QTL_WEEK = 10.0  # ASSUMPTION, not confirmed
DEFAULT_TRANSPORT_PER_QTL = 0.0  # ASSUMPTION, not confirmed

# Probability thresholds (%) for decision rules
HOLD_THRESHOLD_PCT = 30.0  # ASSUMPTION, not confirmed
SELL_THRESHOLD_PCT = 20.0  # ASSUMPTION, not confirmed
