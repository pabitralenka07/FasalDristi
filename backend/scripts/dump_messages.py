"""Write all six sample advice messages (SELL, HOLD, NOT_SURE in EN and OR) for review."""

from __future__ import annotations

import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from backend.messages import build_messages  # noqa: E402

OUTPUT_PATH = PROJECT_ROOT / "backend" / "message_review.txt"


def main() -> int:
    examples = [
        (
            "SELL",
            "hindol",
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
            "HOLD",
            "hindol",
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
            "NOT_SURE",
            "hindol",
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
    ]

    blocks: list[str] = []
    for label, mandi, storage, result in examples:
        msg_en, msg_or = build_messages(mandi=mandi, storage=storage, result=result, unit="qtl")
        blocks.append(f"[{label} - English]\n{msg_en}")
        blocks.append(f"[{label} - Odia]\n{msg_or}")

    OUTPUT_PATH.write_text("\n\n".join(blocks) + "\n", encoding="utf-8")
    print(f"Wrote {len(blocks)} messages to {OUTPUT_PATH.relative_to(PROJECT_ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
