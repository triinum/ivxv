"""Stage 0/1 buy-box rules from the 0→10 Acquisition Roadmap."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class BuyBox:
    max_all_in_pct_of_arv: float = 0.70
    min_equity_pct: float = 0.30
    target_cash_on_cash_min: float = 0.12
    target_cash_on_cash_ideal: float = 0.25
    rehab_pct_of_purchase_max: float = 0.30
    rehab_months_max: float = 6.0
    preferred_beds_min: int = 3
    preferred_baths_min: float = 2.0
    hard_nos: tuple[str, ...] = (
        "flood zone",
        "üleujutusoht",
        "busy road",
        "tihe liiklus",
        "major structural",
        "konstruktsiooniprobleem",
        "backs up to commercial",
        "kõrge kuritegevus",
        "high crime",
    )


DEFAULT_BUY_BOX = BuyBox()
