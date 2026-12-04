"""
Flip Calc — Value Add Investing style flip underwriting.

Calibrated to the sheet example:
  Purchase 95k + Rehab 50k + Holding&Fees 11,902.05 = Total Costs 156,902.05
  ARV 200k → Gross 43,097.95 − Sale 9,500 → Profit 33,597.95
  MAO ≈ 103,598 (at $25k desired profit)
"""

from __future__ import annotations

from dataclasses import asdict, dataclass, fields, replace
from typing import Any, Literal


@dataclass(frozen=True)
class FlipCalcAssumptions:
    closing_costs: float = 2500.0
    rehab_days: int = 60
    market_days: int = 90
    desired_profit: float = 25_000.0
    monthly_insurance: float = 200.0
    monthly_utilities: float = 200.0
    monthly_taxes: float = 200.0
    hard_money_rate: float = 0.07
    hard_money_points: float = 0.01
    hard_money_fees: float = 1500.0
    selling_commission: float = 0.03
    selling_closing_cost: float = 1500.0
    trr_buffer: float = 0.01
    staging: float = 0.0


DEFAULT_FLIP_ASSUMPTIONS = FlipCalcAssumptions()


@dataclass(frozen=True)
class FlipScenarioResult:
    label: Literal["base", "best"]
    purchase: float
    arv: float
    rehab: float
    rehab_days: int
    market_days: int
    holding_days: int
    purchase_closing_total: float
    hard_money_points_amount: float
    monthly_holding_fixed: float
    holding_fixed_total: float
    hard_money_interest: float
    holding_costs_and_fees: float
    total_costs: float
    selling_commission_amount: float
    selling_closing_and_staging: float
    trr_buffer_amount: float
    sale_costs_total: float
    gross_profit: float
    profit: float
    profit_after_desired: float
    meets_desired_profit: bool
    moa: float

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def _round2(n: float) -> float:
    return round(n * 100) / 100


def merge_assumptions(partial: dict[str, Any] | None = None) -> FlipCalcAssumptions:
    if not partial:
        return DEFAULT_FLIP_ASSUMPTIONS
    allowed = {f.name for f in fields(FlipCalcAssumptions)}
    clean = {k: v for k, v in partial.items() if k in allowed and v is not None}
    return replace(DEFAULT_FLIP_ASSUMPTIONS, **clean)


def compute_flip_scenario(
    purchase: float,
    arv: float,
    rehab: float,
    assumptions: dict[str, Any] | FlipCalcAssumptions | None = None,
    label: Literal["base", "best"] = "base",
) -> FlipScenarioResult:
    if isinstance(assumptions, FlipCalcAssumptions):
        a = assumptions
    else:
        a = merge_assumptions(assumptions)

    holding_days = a.rehab_days + a.market_days
    months_held = holding_days / 30.0

    # Points on full purchase + rehab (sheet: 1% × 145k = 1,450 → closing line 5,450)
    hard_money_points_amount = _round2((purchase + rehab) * a.hard_money_points)
    purchase_closing_total = _round2(
        a.closing_costs + a.hard_money_fees + hard_money_points_amount
    )

    monthly_holding_fixed = (
        a.monthly_insurance + a.monthly_utilities + a.monthly_taxes
    )
    holding_fixed_total = _round2(monthly_holding_fixed * months_held)

    # Interest on purchase + half rehab (draw schedule) → sheet 3,452.05
    interest_basis = purchase + rehab / 2.0
    hard_money_interest = _round2(
        interest_basis * a.hard_money_rate * (holding_days / 365.0)
    )

    holding_costs_and_fees = _round2(
        purchase_closing_total + holding_fixed_total + hard_money_interest
    )
    total_costs = _round2(purchase + rehab + holding_costs_and_fees)

    selling_commission_amount = _round2(arv * a.selling_commission)
    trr_buffer_amount = _round2(arv * a.trr_buffer)
    selling_closing_and_staging = _round2(a.selling_closing_cost + a.staging)
    sale_costs_total = _round2(
        selling_commission_amount + selling_closing_and_staging + trr_buffer_amount
    )

    gross_profit = _round2(arv - total_costs)
    profit = _round2(gross_profit - sale_costs_total)
    profit_after_desired = _round2(profit - a.desired_profit)

    # Sheet MAO ≈ purchase + (profit − desired_profit)
    moa = _round2(purchase + profit - a.desired_profit)

    return FlipScenarioResult(
        label=label,
        purchase=purchase,
        arv=arv,
        rehab=rehab,
        rehab_days=a.rehab_days,
        market_days=a.market_days,
        holding_days=holding_days,
        purchase_closing_total=purchase_closing_total,
        hard_money_points_amount=hard_money_points_amount,
        monthly_holding_fixed=monthly_holding_fixed,
        holding_fixed_total=holding_fixed_total,
        hard_money_interest=hard_money_interest,
        holding_costs_and_fees=holding_costs_and_fees,
        total_costs=total_costs,
        selling_commission_amount=selling_commission_amount,
        selling_closing_and_staging=selling_closing_and_staging,
        trr_buffer_amount=trr_buffer_amount,
        sale_costs_total=sale_costs_total,
        gross_profit=gross_profit,
        profit=profit,
        profit_after_desired=profit_after_desired,
        meets_desired_profit=profit >= a.desired_profit,
        moa=moa,
    )


def best_case_from_base(
    purchase: float,
    arv: float,
    rehab: float,
    assumptions: dict[str, Any] | FlipCalcAssumptions | None = None,
) -> tuple[float, float, float, FlipCalcAssumptions]:
    a = (
        assumptions
        if isinstance(assumptions, FlipCalcAssumptions)
        else merge_assumptions(assumptions)
    )
    best_assumptions = replace(
        a,
        rehab_days=max(30, round(a.rehab_days * 0.75)),
        market_days=max(45, round(a.market_days * 0.75)),
    )
    return purchase, arv, _round2(rehab * 0.85), best_assumptions


def run_flip_calc(
    purchase: float,
    arv: float,
    rehab: float,
    assumptions: dict[str, Any] | None = None,
) -> dict[str, Any]:
    merged = merge_assumptions(assumptions)
    base = compute_flip_scenario(purchase, arv, rehab, merged, label="base")
    bp, ba, br, best_a = best_case_from_base(purchase, arv, rehab, merged)
    best = compute_flip_scenario(bp, ba, br, best_a, label="best")
    return {
        "assumptions": asdict(merged),
        "base": base.to_dict(),
        "best": best.to_dict(),
    }
