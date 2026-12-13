"""Fixed English and Odia message templates matching architecture.md.

No live translation. Never uses the words "forecast" or "prediction".
Always includes the data date when available.
"""

from __future__ import annotations

from datetime import date
from typing import Any

MANDI_DISPLAY = {
    "hindol": {"en": "Hindol", "or": "ହିନ୍ଦୋଳ"},
    "udala": {"en": "Udala", "or": "ଉଦଳା"},
}

UNIT_LABELS = {
    "qtl": {"en": "quintal", "or": "କ୍ୱିଣ୍ଟାଲ"},
    "kg": {"en": "kg", "or": "କିଗ୍ରା"},
}


def _format_per_unit(price_per_qtl: float, unit: str) -> str:
    if unit == "kg":
        return f"{price_per_qtl / 100.0:.2f}"
    return str(round(price_per_qtl))


def _format_display_date(raw_date: str | None) -> str | None:
    if not raw_date:
        return None
    try:
        return date.fromisoformat(str(raw_date).strip()).strftime("%d-%m-%Y")
    except ValueError:
        return str(raw_date).strip()


def build_messages(
    mandi: str,
    storage: str,
    result: dict[str, Any],
    unit: str = "qtl",
) -> tuple[str, str]:
    """Return (message_en, message_or) from fixed templates."""
    mandi_key = mandi.strip().lower()
    mandi_names = MANDI_DISPLAY.get(mandi_key, {"en": mandi, "or": mandi})
    mandi_en = mandi_names["en"]
    mandi_or = mandi_names["or"]

    unit_key = "kg" if unit == "kg" else "qtl"
    unit_en = UNIT_LABELS[unit_key]["en"]
    unit_or = UNIT_LABELS[unit_key]["or"]

    decision = result["decision"]
    latest_price = result.get("latest_price")
    formatted_date = _format_display_date(result.get("data_date"))
    ranges: list[dict[str, Any]] = result.get("ranges") or []

    # Incomplete / missing / stale data path (Rule 1)
    if decision == "NOT_SURE" and not ranges:
        date_en = formatted_date if formatted_date else "not available"
        date_or = formatted_date if formatted_date else "ଉପଲବ୍ଧ ନାହିଁ"
        msg_en = (
            f"Not sure — recent price history is missing, older than 3 days, "
            f"or under 2 years (data date: {date_en}). Please decide carefully."
        )
        msg_or = (
            f"ନିଶ୍ଚିତ ନୁହେଁ — ସର୍ବଶେଷ ଦର ତଥ୍ୟ ନାହିଁ, ୩ ଦିନରୁ ଅଧିକ ପୁରୁଣା, କିମ୍ବା ୨ ବର୍ଷରୁ କମ୍ ତଥ୍ୟ ଅଛି "
            f"(ଦର ତାରିଖ: {date_or})। ଭାବିଚିନ୍ତି ନିଷ୍ପତ୍ତି ନିଅନ୍ତୁ।"
        )
        return msg_en, msg_or

    price_str = _format_per_unit(float(latest_price), unit_key)
    date_label = formatted_date or "N/A"

    # No storage path (Rule 2)
    if storage.strip().lower() == "none" and decision == "SELL":
        msg_en = (
            f"Sell now. Potato price at {mandi_en} on {date_label} is ₹{price_str} per {unit_en}. "
            "Without storage, waiting risks spoilage."
        )
        msg_or = (
            f"ଏବେ ବିକ୍ରି କରନ୍ତୁ। {mandi_or} ମଣ୍ଡିରେ {date_label} ରେ ଆଳୁ ଦର {unit_or} ପିଛା ₹{price_str}। "
            "ସଂରକ୍ଷଣ ନଥିବାରୁ ଅପେକ୍ଷା କଲେ ନଷ୍ଟ ହୋଇପାରେ।"
        )
        return msg_en, msg_or

    chosen_days = int(result.get("days") or 14)
    chosen_range = next((r for r in ranges if r["days"] == chosen_days), ranges[-1])
    low_str = _format_per_unit(float(chosen_range["low"]), unit_key)
    high_str = _format_per_unit(float(chosen_range["high"]), unit_key)
    break_even = result["break_even_pct"]
    beat_pct = result["beat_cost_pct"]

    if decision == "HOLD":
        msg_en = (
            f"Hold {chosen_days} days (data date {date_label}). "
            f"Likely range from past price movements is ₹{low_str} to ₹{high_str} per {unit_en}. "
            f"Covering costs needs a {break_even}% rise, which happened in {beat_pct}% of past {chosen_days}-day periods."
        )
        msg_or = (
            f"{chosen_days} ଦିନ ରଖନ୍ତୁ (ଦର ତାରିଖ {date_label})। "
            f"ପୂର୍ବ ଦର ଗତିବିଧି ଅନୁଯାୟୀ {unit_or} ପିଛା ସମ୍ଭାବ୍ୟ ପରିସର ₹{low_str} ରୁ ₹{high_str}। "
            f"ଖର୍ଚ୍ଚ ଉଠାଇବାକୁ {break_even}% ବୃଦ୍ଧି ଦରକାର, ଯାହା ପୂର୍ବରୁ {beat_pct}% ସମୟରେ ହୋଇଥିଲା।"
        )
        return msg_en, msg_or

    if decision == "SELL":
        msg_en = (
            f"Sell now. Latest price at {mandi_en} ({date_label}) is ₹{price_str} per {unit_en}. "
            f"Likely range from past price movements over {chosen_days} days is ₹{low_str} to ₹{high_str} per {unit_en}. "
            f"Covering costs needs a {break_even}% rise, which happened in {beat_pct}% of past periods."
        )
        msg_or = (
            f"ଏବେ ବିକ୍ରି କରନ୍ତୁ। {mandi_or} ମଣ୍ଡିରେ {date_label} ର ସର୍ବଶେଷ ଦର {unit_or} ପିଛା ₹{price_str}। "
            f"ପୂର୍ବ ଦର ଗତିବିଧି ଅନୁଯାୟୀ {chosen_days} ଦିନରେ ସମ୍ଭାବ୍ୟ ପରିସର ₹{low_str} ରୁ ₹{high_str}। "
            f"ଖର୍ଚ୍ଚ ଉଠାଇବାକୁ {break_even}% ବୃଦ୍ଧି ଦରକାର, ଯାହା ପୂର୍ବରୁ {beat_pct}% ସମୟରେ ହୋଇଥିଲା।"
        )
        return msg_en, msg_or

    msg_en = (
        f"Not sure — decide carefully (data date {date_label}). "
        f"Likely range from past price movements over {chosen_days} days is ₹{low_str} to ₹{high_str} per {unit_en}. "
        f"Covering costs needs a {break_even}% rise, which happened in {beat_pct}% of past periods."
    )
    msg_or = (
        f"ନିଶ୍ଚିତ ନୁହେଁ — ଭାବିଚିନ୍ତି ନିଷ୍ପତ୍ତି ନିଅନ୍ତୁ (ଦର ତାରିଖ {date_label})। "
        f"ପୂର୍ବ ଦର ଗତିବିଧି ଅନୁଯାୟୀ {chosen_days} ଦିନରେ ସମ୍ଭାବ୍ୟ ପରିସର ₹{low_str} ରୁ ₹{high_str}। "
        f"ଖର୍ଚ୍ଚ ଉଠାଇବାକୁ {break_even}% ବୃଦ୍ଧି ଦରକାର, ଯାହା ପୂର୍ବରୁ {beat_pct}% ସମୟରେ ହୋଇଥିଲା।"
    )
    return msg_en, msg_or
