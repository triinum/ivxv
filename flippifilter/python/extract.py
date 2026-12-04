"""Pull deal numbers from listing / PDF plain text."""

from __future__ import annotations

import re
from typing import Any

from .buy_box import DEFAULT_BUY_BOX


def _parse_money(text: str, patterns: list[str]) -> float | None:
    for pattern in patterns:
        match = re.search(pattern, text, flags=re.I)
        if not match:
            continue
        raw = (match.group(1) or "").replace(",", "").replace(" ", "")
        try:
            value = float(raw)
        except ValueError:
            continue
        if value > 0:
            return value
    return None


def _parse_count(text: str, patterns: list[str]) -> float | None:
    for pattern in patterns:
        match = re.search(pattern, text, flags=re.I)
        if not match:
            continue
        try:
            value = float(match.group(1))
        except ValueError:
            continue
        if value > 0:
            return value
    return None


def _parse_percent(text: str, patterns: list[str]) -> float | None:
    """Return fraction: 3% → 0.03, 1% → 0.01, 0.03 → 0.03."""
    for pattern in patterns:
        match = re.search(pattern, text, flags=re.I)
        if not match:
            continue
        try:
            value = float(match.group(1))
        except ValueError:
            continue
        if value < 0:
            continue
        if value == 0:
            return 0.0
        if "%" in match.group(0) or value >= 1:
            return value / 100.0
        return value
    return None


def extract_deal_inputs(text: str) -> dict[str, Any]:
    normalized = text.replace("\u00a0", " ")

    purchase = _parse_money(
        normalized,
        [
            r"(?:asking\s*price|list(?:ing)?\s*price|ostuhind|purchase(?:\s*price)?|price)\s*[:=]?\s*\$?\s*([\d,.]+)",
            r"\$\s*([\d,]{5,})(?:\s*(?:asking|list|ost))?",
        ],
    )
    arv = _parse_money(
        normalized,
        [
            r"(?:after[\s-]?repair\s*value|järelväärtus|zestimate|estimated\s*value)\s*[:=~-]?\s*\$?\s*([\d,.]+)",
            r"\barv\b[^\n$]{0,40}\$\s*([\d,.]+)",
            r"(?:sold\s+comps?[^\n$]{0,40})\$\s*([\d,.]+)",
        ],
    )
    rehab = _parse_money(
        normalized,
        [
            r"(?:rehab(?:\s*(?:base\s*case|estimate))?|remont(?:i)?(?:\s*hinnang)?|repairs?)\s*[:=~-]?\s*\$?\s*([\d,.]+)",
        ],
    )
    closing = _parse_money(
        normalized,
        [r"(?:buy[\s-]?side\s*)?closing(?:\s*costs?)?\s*[:=~-]?\s*\$?\s*([\d,.]+)"],
    )

    beds = _parse_count(
        normalized,
        [
            r"(\d+)\s*(?:bed(?:room)?s?|magamistuba|mag)",
            r"(\d+)\s*/\s*\d+\s*(?:bath|vann)",
        ],
    )
    baths = _parse_count(
        normalized,
        [
            r"(\d+(?:\.\d+)?)\s*(?:bath(?:room)?s?|vannituba|vann)",
            r"\d+\s*/\s*(\d+(?:\.\d+)?)\s*(?:bath|vann)",
        ],
    )
    sqft = _parse_count(
        normalized,
        [
            r"(?:sqft|sq\.?\s*ft\.?|pindala)\s*[:=]?\s*([\d,.]+)",
            r"([\d,.]+)\s*(?:sqft|sq\.?\s*ft)",
        ],
    )

    rehab_days = _parse_count(
        normalized,
        [
            r"(?:time\s*until\s*rehab|rehab(?:\s*complete)?)\s*[:=]?\s*(\d+)\s*(?:days|p)",
            r"(\d+)\s*(?:days|päeva)[^\n]{0,20}(?:rehab|remont)",
        ],
    )
    market_days = _parse_count(
        normalized,
        [r"(?:time\s*on\s*market|listing\s*\+\s*contract|turuaeg)[^\d]{0,40}(\d+)"],
    )

    desired_profit = _parse_money(
        normalized,
        [
            r"(?:desired\s*profit|soovitud\s*kasum|base\s*case\s*desired\s*profit)\s*[:=]?\s*\$?\s*([\d,.]+)"
        ],
    )

    monthly_insurance = _parse_money(
        normalized, [r"(?:monthly\s*insurance|kindlustus)\s*[:=]?\s*\$?\s*([\d,.]+)"]
    )
    monthly_utilities = _parse_money(
        normalized, [r"(?:monthly\s*utilities|kommunaal)\s*[:=]?\s*\$?\s*([\d,.]+)"]
    )
    monthly_taxes = _parse_money(
        normalized, [r"(?:monthly\s*taxes|kuu\s*maksud)\s*[:=]?\s*\$?\s*([\d,.]+)"]
    )

    hard_money_rate = _parse_percent(
        normalized,
        [r"(?:hard\s*money\s*interest(?:\s*rate)?|hm\s*rate)\s*[:=]?\s*([\d.]+)\s*%?"],
    )
    hard_money_points = _parse_percent(
        normalized,
        [r"(?:hard\s*money\s*points|hm\s*points)\s*[:=]?\s*([\d.]+)\s*%?"],
    )
    hard_money_fees = _parse_money(
        normalized, [r"(?:hard\s*money\s*fees|hm\s*fees)\s*[:=]?\s*\$?\s*([\d,.]+)"]
    )

    selling_commission = _parse_percent(
        normalized, [r"(?:selling\s*commission)\s*[:=]?\s*([\d.]+)\s*%?"]
    )
    selling_closing_cost = _parse_money(
        normalized, [r"(?:selling\s*closing(?:\s*cost)?)\s*[:=]?\s*\$?\s*([\d,.]+)"]
    )
    trr_buffer = _parse_percent(
        normalized, [r"(?:trr\s*buffer)\s*[:=]?\s*([\d.]+)\s*%?"]
    )
    staging = _parse_money(
        normalized, [r"(?:staging(?:\s*and\s*design)?)\s*[:=]?\s*\$?\s*([\d,.]+)"]
    )

    address_match = re.search(
        r"(?:address|aadress)\s*[:=]\s*([^\n]{8,80})", normalized, flags=re.I
    )

    lower = normalized.lower()
    hard_no_hits: list[str] = []
    for item in DEFAULT_BUY_BOX.hard_nos:
        needle = item.lower()
        idx = lower.find(needle)
        if idx < 0:
            continue
        window = lower[max(0, idx - 12) : idx]
        if re.search(r"\b(not|no|pole|ei\s+ole|without)\s*$", window, flags=re.I):
            continue
        hard_no_hits.append(item)

    return {
        "purchase": purchase,
        "arv": arv,
        "rehab": rehab,
        "closing": closing,
        "beds": beds,
        "baths": baths,
        "sqft": sqft,
        "rehab_days": int(rehab_days) if rehab_days else None,
        "market_days": int(market_days) if market_days else None,
        "desired_profit": desired_profit,
        "monthly_insurance": monthly_insurance,
        "monthly_utilities": monthly_utilities,
        "monthly_taxes": monthly_taxes,
        "hard_money_rate": hard_money_rate,
        "hard_money_points": hard_money_points,
        "hard_money_fees": hard_money_fees,
        "selling_commission": selling_commission,
        "selling_closing_cost": selling_closing_cost,
        "trr_buffer": trr_buffer,
        "staging": staging,
        "address": address_match.group(1).strip() if address_match else None,
        "hard_no_hits": hard_no_hits,
    }
