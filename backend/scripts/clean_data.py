"""Reproducible cleaner for raw Agmarknet Odisha potato price exports.

Reads all raw files in backend/data/raw/, skipping comment lines (#), title
rows, blank lines, and repeated header rows, and supports both 12-column
(Price Date) and 14-column (Arrival Quantity / Arrival Unit / Arrival Date)
Agmarknet CSV layouts (as well as raw JSON files if present).

Filtering and normalization:
- Keeps only Hindol APMC and Udala APMC rows for Potato.
- Strips thousand commas from prices and arrival quantities.
- Parses dates as DD-MM-YYYY (with YYYY-MM-DD fallback for JSON).

Deduplication and merge rule (never invents, fills, or interpolates missing days):
- Exact duplicate records are ignored.
- Records are grouped by (market, date). If multiple distinct prices remain on
  the same date, a warning is printed and values are merged per date using:
  - modal_price : median of valid positive modal prices on that date
  - min_price   : minimum of valid positive min prices on that date
  - max_price   : maximum of valid positive max prices on that date
  - arrival_qty : sum of valid arrival quantities on that date (blank if missing)
- outlier_flag is set to 1 when modal_price differs by more than 30% from BOTH
  the previous recorded day and the next recorded day, else 0. Prices are never modified.
"""

from __future__ import annotations

import csv
import json
import statistics
import sys
from collections import defaultdict
from datetime import datetime
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
RAW_DIR = PROJECT_ROOT / "backend" / "data" / "raw"
CLEAN_DIR = PROJECT_ROOT / "backend" / "data" / "clean"

TARGET_MARKETS = {
    "hindol apmc": ("hindol", "Hindol APMC"),
    "udala apmc": ("udala", "Udala APMC"),
}

CLEAN_COLUMNS = [
    "date",
    "min_price",
    "max_price",
    "modal_price",
    "arrival_qty",
    "outlier_flag",
]


def _norm_key(key: str) -> str:
    return "".join(ch for ch in key.lower().strip() if ch.isalnum())


def _pick(row: dict[str, object], candidates: tuple[str, ...]) -> str:
    norm_map = {_norm_key(k): v for k, v in row.items()}
    for c in candidates:
        val = norm_map.get(_norm_key(c))
        if val is not None and str(val).strip() != "":
            return str(val).strip()
    return ""


def _parse_date(raw: str) -> str | None:
    text = raw.strip()
    if not text:
        return None
    for fmt in ("%d-%m-%Y", "%d/%m-%Y", "%Y-%m-%d", "%d-%b-%Y"):
        try:
            return datetime.strptime(text, fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def _parse_number(raw: str) -> float | None:
    text = raw.strip().replace(",", "")
    if not text or text.upper() in ("NR", "NA", "N/A", "-", "--"):
        return None
    try:
        return float(text)
    except ValueError:
        return None


def _is_header_row(row: list[str]) -> bool:
    if not row:
        return False
    first = row[0].strip().lower()
    if first in ("state/ut", "state"):
        return True
    normed = {_norm_key(c) for c in row if c.strip()}
    return "market" in normed and "commodity" in normed and "modalprice" in normed


def _read_csv_rows(path: Path) -> list[dict[str, object]]:
    rows: list[dict[str, object]] = []
    current_headers: list[str] | None = None

    with path.open("r", encoding="utf-8-sig", errors="replace", newline="") as fh:
        reader = csv.reader(fh)
        for raw_row in reader:
            if not raw_row:
                continue
            first_cell = raw_row[0].strip()
            if not any(cell.strip() for cell in raw_row):
                continue
            if first_cell.startswith("#"):
                continue
            if _is_header_row(raw_row):
                current_headers = [cell.strip() for cell in raw_row]
                continue
            if current_headers is None:
                # Title or preamble line before first header
                continue
            if any("daily price report" in cell.lower() for cell in raw_row):
                continue
            if len(raw_row) != len(current_headers):
                continue

            rows.append(dict(zip(current_headers, raw_row)))

    return rows


def _read_raw_rows(path: Path) -> list[dict[str, object]]:
    if path.suffix.lower() == ".json":
        data = json.loads(path.read_text(encoding="utf-8"))
        if isinstance(data, dict) and isinstance(data.get("records"), list):
            return [r for r in data["records"] if isinstance(r, dict)]
        if isinstance(data, list):
            return [r for r in data if isinstance(r, dict)]
        return []
    return _read_csv_rows(path)


def _format_num(value: float | None) -> str:
    if value is None:
        return ""
    return f"{value:.2f}"


def _compute_outlier_flags(daily_rows: list[dict[str, float | str | None]]) -> list[int]:
    """Flag 1 if modal_price differs by >30% from both adjacent recorded days."""
    n = len(daily_rows)
    flags = [0] * n
    for i in range(1, n - 1):
        prev_modal = float(daily_rows[i - 1]["modal_price"])  # type: ignore[arg-type]
        curr_modal = float(daily_rows[i]["modal_price"])  # type: ignore[arg-type]
        next_modal = float(daily_rows[i + 1]["modal_price"])  # type: ignore[arg-type]
        if prev_modal <= 0 or next_modal <= 0:
            continue
        diff_prev = abs(curr_modal - prev_modal) / prev_modal
        diff_next = abs(curr_modal - next_modal) / next_modal
        if diff_prev > 0.30 and diff_next > 0.30:
            flags[i] = 1
    return flags


def main() -> int:
    if not RAW_DIR.exists():
        print(f"Raw directory does not exist: {RAW_DIR}")
        return 1

    raw_files = sorted(
        [p for p in RAW_DIR.iterdir() if p.is_file() and p.suffix.lower() in (".csv", ".json")]
    )
    if not raw_files:
        print(f"No raw .csv or .json files found in {RAW_DIR}.")
        return 1

    varieties_by_mandi: dict[str, set[tuple[str, str]]] = defaultdict(set)
    seen_exact: set[tuple[object, ...]] = set()
    grouped: dict[str, dict[str, list[dict[str, float | None]]]] = {
        "hindol": defaultdict(list),
        "udala": defaultdict(list),
    }

    total_scanned = 0
    kept_raw = 0
    for file_path in raw_files:
        rows = _read_raw_rows(file_path)
        for row in rows:
            total_scanned += 1

            market = _pick(row, ("Market", "market", "Market Name"))
            target = TARGET_MARKETS.get(market.lower())
            if target is None:
                continue
            mandi_id, _ = target

            commodity = _pick(row, ("Commodity", "commodity"))
            if commodity.lower() != "potato":
                continue

            date_iso = _parse_date(
                _pick(row, ("Price Date", "Arrival Date", "Arrival_Date", "arrival_date", "date"))
            )
            modal = _parse_number(_pick(row, ("Modal Price", "Modal_Price", "modal_price")))
            if date_iso is None or modal is None or modal <= 0:
                continue

            min_p = _parse_number(_pick(row, ("Min Price", "Min_Price", "min_price")))
            max_p = _parse_number(_pick(row, ("Max Price", "Max_Price", "max_price")))
            if min_p is not None and min_p <= 0:
                min_p = None
            if max_p is not None and max_p <= 0:
                max_p = None

            arrival = _parse_number(
                _pick(row, ("Arrival Quantity", "Arrivals", "arrivals", "Arrival_Quantity"))
            )
            if arrival is not None and arrival < 0:
                arrival = None

            variety = _pick(row, ("Variety", "variety")) or "(unspecified)"
            grade = _pick(row, ("Grade", "grade")) or "(unspecified)"
            varieties_by_mandi[mandi_id].add((variety, grade))

            dedup_key = (mandi_id, date_iso, variety, grade, min_p, max_p, modal, arrival)
            if dedup_key in seen_exact:
                continue
            seen_exact.add(dedup_key)

            kept_raw += 1
            grouped[mandi_id][date_iso].append(
                {
                    "min": min_p,
                    "max": max_p,
                    "modal": modal,
                    "arrival": arrival,
                }
            )

    print(f"Scanned {total_scanned} data rows across {len(raw_files)} file(s); kept {kept_raw} unique target records.")
    print("\nVarieties and grades found:")
    for mandi_id, market_label in TARGET_MARKETS.values():
        pairs = sorted(varieties_by_mandi.get(mandi_id, set()))
        print(f"  {market_label}:")
        if not pairs:
            print("    (none)")
        else:
            for variety, grade in pairs:
                print(f"    - Variety: {variety} | Grade: {grade}")

    CLEAN_DIR.mkdir(parents=True, exist_ok=True)
    disagreements: list[str] = []

    for mandi_id, market_label in TARGET_MARKETS.values():
        by_date = grouped[mandi_id]
        if not by_date:
            print(f"\n{market_label}: 0 valid rows; skipped.")
            continue

        daily_rows: list[dict[str, float | str | None]] = []
        for date_iso in sorted(by_date.keys()):
            entries = by_date[date_iso]
            modals = [float(e["modal"]) for e in entries if e["modal"] is not None]
            mins = [float(e["min"]) for e in entries if e["min"] is not None]
            maxs = [float(e["max"]) for e in entries if e["max"] is not None]
            arrivals = [float(e["arrival"]) for e in entries if e["arrival"] is not None]

            median_modal = float(statistics.median(modals))
            if len(entries) > 1 and len(set(modals)) > 1:
                disagreements.append(
                    f"  WARNING [{market_label}] {date_iso}: disagreeing modal prices {modals} -> median {_format_num(median_modal)}"
                )

            daily_rows.append(
                {
                    "date": date_iso,
                    "min_price": min(mins) if mins else None,
                    "max_price": max(maxs) if maxs else None,
                    "modal_price": median_modal,
                    "arrival_qty": sum(arrivals) if arrivals else None,
                }
            )

        outlier_flags = _compute_outlier_flags(daily_rows)
        out_path = CLEAN_DIR / f"{mandi_id}.csv"

        with out_path.open("w", newline="", encoding="utf-8") as fh:
            writer = csv.DictWriter(fh, fieldnames=CLEAN_COLUMNS)
            writer.writeheader()
            for row_data, flag in zip(daily_rows, outlier_flags):
                writer.writerow(
                    {
                        "date": row_data["date"],
                        "min_price": _format_num(row_data["min_price"]),  # type: ignore[arg-type]
                        "max_price": _format_num(row_data["max_price"]),  # type: ignore[arg-type]
                        "modal_price": _format_num(row_data["modal_price"]),  # type: ignore[arg-type]
                        "arrival_qty": _format_num(row_data["arrival_qty"]),  # type: ignore[arg-type]
                        "outlier_flag": flag,
                    }
                )

        flagged_count = sum(outlier_flags)
        print(
            f"\n{market_label}: wrote {len(daily_rows)} daily rows "
            f"(outlier_flag=1 on {flagged_count} day(s)) -> {out_path.relative_to(PROJECT_ROOT)}"
        )

    if disagreements:
        print(f"\nDate price disagreements ({len(disagreements)}):")
        for msg in disagreements:
            print(msg)
    else:
        print("\nDate price disagreements: 0")

    return 0


if __name__ == "__main__":
    sys.exit(main())
