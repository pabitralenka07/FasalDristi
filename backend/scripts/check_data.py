"""Check cleaned mandi CSV coverage, gaps, and schema without modifying data.

Reports per mandi in backend/data/clean/:
- first date
- last date
- rows
- missing calendar days
- missing weekdays (Mon-Fri)
- longest gap in days
- flagged outliers and arrival_qty coverage
"""

from __future__ import annotations

import csv
import sys
from datetime import date, timedelta
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
CLEAN_DIR = PROJECT_ROOT / "backend" / "data" / "clean"

EXPECTED_COLUMNS = [
    "date",
    "min_price",
    "max_price",
    "modal_price",
    "arrival_qty",
    "outlier_flag",
]


def check_csv(csv_path: Path) -> None:
    dates: list[date] = []
    invalid_modal = 0
    outliers = 0
    with_arrivals = 0
    fieldnames: list[str] = []

    with csv_path.open("r", newline="", encoding="utf-8") as fh:
        reader = csv.DictReader(fh)
        fieldnames = list(reader.fieldnames or [])
        for row in reader:
            raw_date = (row.get("date") or "").strip()
            if not raw_date:
                continue
            d = date.fromisoformat(raw_date)
            dates.append(d)

            raw_modal = (row.get("modal_price") or "").strip()
            try:
                if not raw_modal or float(raw_modal) <= 0:
                    invalid_modal += 1
            except ValueError:
                invalid_modal += 1

            if (row.get("outlier_flag") or "").strip() == "1":
                outliers += 1
            if (row.get("arrival_qty") or "").strip() != "":
                with_arrivals += 1

    mandi_label = csv_path.stem.capitalize()
    print(f"\n[{mandi_label}] ({csv_path.relative_to(PROJECT_ROOT)})")
    if fieldnames != EXPECTED_COLUMNS:
        print(f"  Schema warning        : expected {EXPECTED_COLUMNS}, got {fieldnames}")
    if not dates:
        print("  No rows found.")
        return

    unique_dates = sorted(set(dates))
    first_date = unique_dates[0]
    last_date = unique_dates[-1]
    row_count = len(dates)
    duplicate_dates = row_count - len(unique_dates)

    total_span_days = (last_date - first_date).days + 1
    missing_calendar_days = total_span_days - len(unique_dates)

    recorded_set = set(unique_dates)
    missing_weekdays = 0
    cursor = first_date
    while cursor <= last_date:
        if cursor.weekday() < 5 and cursor not in recorded_set:
            missing_weekdays += 1
        cursor += timedelta(days=1)

    longest_gap_days = 0
    for prev_d, next_d in zip(unique_dates, unique_dates[1:]):
        gap = (next_d - prev_d).days - 1
        if gap > longest_gap_days:
            longest_gap_days = gap

    print(f"  First date            : {first_date.isoformat()}")
    print(f"  Last date             : {last_date.isoformat()}")
    print(f"  Rows                  : {row_count}")
    print(f"  Missing calendar days : {missing_calendar_days}")
    print(f"  Missing weekdays      : {missing_weekdays}")
    print(f"  Longest gap in days   : {longest_gap_days}")
    print(f"  Rows with arrival_qty : {with_arrivals}")
    print(f"  Outlier flags (=1)    : {outliers}")
    if duplicate_dates > 0 or invalid_modal > 0:
        print(f"  Warnings              : duplicate_dates={duplicate_dates}, invalid_modal={invalid_modal}")


def main() -> int:
    if not CLEAN_DIR.exists():
        print(f"Clean directory not found: {CLEAN_DIR}")
        return 1

    csv_files = sorted(CLEAN_DIR.glob("*.csv"))
    if not csv_files:
        print(f"No cleaned CSV files found in {CLEAN_DIR}. Run clean_data.py first.")
        return 1

    for csv_path in csv_files:
        check_csv(csv_path)

    return 0


if __name__ == "__main__":
    sys.exit(main())
