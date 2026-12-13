"""Run empirical advice checks across Hindol and Udala on cleaned CSVs."""

from __future__ import annotations

import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from backend.decision import advise  # noqa: E402


def main() -> int:
    mandis = ("hindol", "udala")
    storages = ("none", "home", "cold")
    as_of_cases: list[tuple[str, str | None]] = [
        ("latest", None),
        ("2025-06-15", "2025-06-15"),
    ]

    for mandi in mandis:
        for label, as_of in as_of_cases:
            print(f"\n=== {mandi.upper()} | as_of={label} | qty=10 qtl ===")
            for storage in storages:
                res = advise(
                    mandi=mandi,
                    quantity_qtl=10.0,
                    storage=storage,
                    as_of=as_of,
                )
                print(
                    f"  [{storage}] decision={res['decision']} | "
                    f"latest_price={res['latest_price']} | data_date={res['data_date']}"
                )
                for r in res["ranges"]:
                    print(
                        f"    {r['days']}d range: low={r['low']} mid={r['mid']} high={r['high']} | "
                        f"break_even={r['break_even_pct']}% | beat_cost={r['beat_cost_pct']}%"
                    )

    return 0


if __name__ == "__main__":
    sys.exit(main())
