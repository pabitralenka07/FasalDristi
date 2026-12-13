"""SAMPLE test fetcher for Odisha potato mandi prices via data.gov.in Agmarknet API.

Fetches ONLY one small page (limit=100, offset=0) per pilot mandi (Hindol, Udala)
to inspect date coverage and total row counts before any full download.
Never fabricates or fills in prices.
"""

from __future__ import annotations

import json
import os
import socket
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime
from pathlib import Path

RESOURCE_ID = "35985678-0d79-46b4-9ed6-6f13308a1d24"
API_URL = f"https://api.data.gov.in/resource/{RESOURCE_ID}"
PAGE_LIMIT = 100
REQUEST_TIMEOUT_SECONDS = 120
MAX_ATTEMPTS = 3
RETRY_DELAYS = (5, 15)

PROJECT_ROOT = Path(__file__).resolve().parents[2]
ENV_PATH = PROJECT_ROOT / ".env"
RAW_DIR = PROJECT_ROOT / "backend" / "data" / "raw"

MANDIS = [
    {"id": "hindol", "state": "Odisha", "district": "Dhenkanal", "market": "Hindol"},
    {"id": "udala", "state": "Odisha", "district": "Mayurbhanj", "market": "Udala"},
]

DATE_FORMATS = ("%d/%m/%Y", "%d-%m-%Y", "%Y-%m-%d", "%d-%b-%Y", "%d/%b/%Y")


def load_env_key(env_path: Path, key_name: str) -> str:
    """Read key_name from process environment or root .env without external dependencies."""
    from_env = os.environ.get(key_name, "").strip()
    if from_env:
        return from_env

    if not env_path.exists():
        return ""

    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        if k.strip() == key_name:
            return v.strip().strip('"').strip("'")
    return ""


def parse_record_date(record: dict[str, object]) -> str | None:
    """Extract and normalize Arrival_Date / arrival_date to YYYY-MM-DD if valid."""
    raw = record.get("Arrival_Date") or record.get("arrival_date") or record.get("date")
    if not raw:
        return None
    text = str(raw).strip()
    for fmt in DATE_FORMATS:
        try:
            return datetime.strptime(text, fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def _sanitize(text: str, api_key: str) -> str:
    if api_key:
        return text.replace(api_key, "***")
    return text


def _describe_error(exc: Exception, api_key: str) -> str:
    if isinstance(exc, (TimeoutError, socket.timeout)):
        return f"timed out after {REQUEST_TIMEOUT_SECONDS}s"
    if isinstance(exc, urllib.error.HTTPError):
        return f"HTTP {exc.code} ({_sanitize(str(exc.reason), api_key)})"
    if isinstance(exc, urllib.error.URLError):
        if isinstance(exc.reason, (TimeoutError, socket.timeout)):
            return f"timed out after {REQUEST_TIMEOUT_SECONDS}s"
        return f"network error ({_sanitize(str(exc.reason), api_key)})"
    if isinstance(exc, json.JSONDecodeError):
        return "invalid JSON response"
    return f"network error ({_sanitize(str(exc), api_key)})"


def _request_json_with_retry(
    mandi_name: str,
    url: str,
    api_key: str,
) -> dict[str, object] | None:
    """Fetch JSON with 120s timeout and up to 3 attempts (waits 5s, then 15s)."""
    req = urllib.request.Request(url, headers={"Accept": "application/json"})

    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            with urllib.request.urlopen(req, timeout=REQUEST_TIMEOUT_SECONDS) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except (
            TimeoutError,
            socket.timeout,
            urllib.error.HTTPError,
            urllib.error.URLError,
            json.JSONDecodeError,
            OSError,
        ) as exc:
            reason = _describe_error(exc, api_key)
            print(f"  {mandi_name}: try {attempt}/{MAX_ATTEMPTS} failed — {reason}")
            if attempt < MAX_ATTEMPTS:
                wait_seconds = RETRY_DELAYS[attempt - 1]
                print(f"  {mandi_name}: waiting {wait_seconds}s before retry...")
                time.sleep(wait_seconds)
            else:
                print(f"  {mandi_name}: all {MAX_ATTEMPTS} tries failed, skipping.")
                return None

    return None


def fetch_sample_page(
    api_key: str,
    state: str,
    district: str,
    market: str,
    commodity: str = "Potato",
) -> dict[str, object] | None:
    """Fetch a single small page from data.gov.in; try TitleCase then lowercase filter keys."""
    filter_variants = [
        {
            "filters[State]": state,
            "filters[District]": district,
            "filters[Market]": market,
            "filters[Commodity]": commodity,
        },
        {
            "filters[state]": state,
            "filters[district]": district,
            "filters[market]": market,
            "filters[commodity]": commodity,
        },
    ]

    last_payload: dict[str, object] | None = None
    for filters in filter_variants:
        params = {
            "api-key": api_key,
            "format": "json",
            "limit": str(PAGE_LIMIT),
            "offset": "0",
            **filters,
        }
        url = f"{API_URL}?{urllib.parse.urlencode(params)}"
        payload = _request_json_with_retry(market, url, api_key)
        if payload is None:
            return None
        last_payload = payload
        records = payload.get("records")
        if isinstance(records, list) and len(records) > 0:
            return payload

    return last_payload


def main() -> int:
    api_key = load_env_key(ENV_PATH, "DATA_GOV_API_KEY")
    if not api_key:
        print(
            "DATA_GOV_API_KEY is missing.\n"
            f"Create {ENV_PATH} with:\n"
            "  DATA_GOV_API_KEY=your_api_key_here\n"
            "Get a free API key from https://data.gov.in and re-run this script."
        )
        return 1

    RAW_DIR.mkdir(parents=True, exist_ok=True)
    print(f"Running SAMPLE API check (limit={PAGE_LIMIT}, timeout={REQUEST_TIMEOUT_SECONDS}s)...")

    for mandi in MANDIS:
        print(f"\n[{mandi['market']} ({mandi['district']})]")
        payload = fetch_sample_page(
            api_key=api_key,
            state=mandi["state"],
            district=mandi["district"],
            market=mandi["market"],
        )
        if payload is None:
            continue

        records = payload.get("records")
        if not isinstance(records, list):
            print("  Unexpected response format (missing 'records' list).")
            continue

        out_path = RAW_DIR / f"sample_{mandi['id']}.json"
        out_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")

        dates = [d for rec in records if isinstance(rec, dict) and (d := parse_record_date(rec))]
        earliest = min(dates) if dates else "N/A"
        latest = max(dates) if dates else "N/A"
        total = payload.get("total", "unknown")

        print(f"  Rows returned : {len(records)} (API total reported: {total})")
        print(f"  Earliest date : {earliest}")
        print(f"  Latest date   : {latest}")
        print(f"  Saved sample  : {out_path.relative_to(PROJECT_ROOT)}")

    return 0


if __name__ == "__main__":
    sys.exit(main())
