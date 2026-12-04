"""Orchestrate Flip Calc + buy-box checks into a flip verdict."""

from __future__ import annotations

from typing import Any

from .buy_box import DEFAULT_BUY_BOX, BuyBox
from .extract import extract_deal_inputs
from .flip_calc import DEFAULT_FLIP_ASSUMPTIONS, run_flip_calc


def _money(n: float | None, digits: int = 0) -> str:
    if n is None:
        return "—"
    return f"${n:,.{digits}f}"


def _pct(n: float | None) -> str:
    if n is None:
        return "—"
    return f"{n * 100:.1f}%"


def _coalesce(value: Any, default: Any) -> Any:
    return default if value is None else value


def _with_flip_defaults(inputs: dict[str, Any]) -> dict[str, Any]:
    next_inputs = dict(inputs)
    purchase = next_inputs.get("purchase")
    if purchase and not next_inputs.get("rehab"):
        next_inputs["rehab"] = round(purchase * 0.35)
    if purchase and not next_inputs.get("arv"):
        rehab = next_inputs.get("rehab") or round(purchase * 0.35)
        next_inputs["arv"] = round((purchase + rehab) / 0.7)
    return next_inputs


def _assumptions_from_inputs(inputs: dict[str, Any]) -> dict[str, Any]:
    d = DEFAULT_FLIP_ASSUMPTIONS
    return {
        "closing_costs": _coalesce(inputs.get("closing"), d.closing_costs),
        "rehab_days": _coalesce(inputs.get("rehab_days"), d.rehab_days),
        "market_days": _coalesce(inputs.get("market_days"), d.market_days),
        "desired_profit": _coalesce(inputs.get("desired_profit"), d.desired_profit),
        "monthly_insurance": _coalesce(
            inputs.get("monthly_insurance"), d.monthly_insurance
        ),
        "monthly_utilities": _coalesce(
            inputs.get("monthly_utilities"), d.monthly_utilities
        ),
        "monthly_taxes": _coalesce(inputs.get("monthly_taxes"), d.monthly_taxes),
        "hard_money_rate": _coalesce(inputs.get("hard_money_rate"), d.hard_money_rate),
        "hard_money_points": _coalesce(
            inputs.get("hard_money_points"), d.hard_money_points
        ),
        "hard_money_fees": _coalesce(inputs.get("hard_money_fees"), d.hard_money_fees),
        "selling_commission": _coalesce(
            inputs.get("selling_commission"), d.selling_commission
        ),
        "selling_closing_cost": _coalesce(
            inputs.get("selling_closing_cost"), d.selling_closing_cost
        ),
        "trr_buffer": _coalesce(inputs.get("trr_buffer"), d.trr_buffer),
        "staging": _coalesce(inputs.get("staging"), d.staging),
    }


def underwrite_deal(
    inputs: dict[str, Any],
    buy_box: BuyBox = DEFAULT_BUY_BOX,
) -> dict[str, Any]:
    original_arv = inputs.get("arv")
    filled = _with_flip_defaults(inputs)
    assumption_partials = _assumptions_from_inputs(filled)

    purchase = filled.get("purchase")
    arv = filled.get("arv")
    rehab = filled.get("rehab")
    has_core = purchase is not None and arv is not None and rehab is not None

    flip_base: dict[str, Any] | None = None
    flip_best: dict[str, Any] | None = None
    assumptions = assumption_partials

    if has_core:
        flip = run_flip_calc(
            float(purchase),
            float(arv),
            float(rehab),
            assumption_partials,
        )
        assumptions = flip["assumptions"]
        flip_base = flip["base"]
        flip_best = flip["best"]

    all_in = flip_base["total_costs"] if flip_base else None
    moa_flip = flip_base["moa"] if flip_base else None
    mao_roadmap = None
    if has_core and flip_base:
        mao_roadmap = (
            float(arv) * buy_box.max_all_in_pct_of_arv
            - float(rehab)
            - flip_base["holding_costs_and_fees"]
        )
    mao = moa_flip if moa_flip is not None else mao_roadmap

    all_in_pct = (all_in / float(arv)) if all_in is not None and arv else None
    rehab_pct = (
        (float(rehab) / float(purchase)) if purchase and rehab else None
    )

    checks: list[dict[str, str]] = []

    if flip_base:
        checks.append(
            {
                "id": "desired_profit",
                "label": f"Total profit ≥ {_money(assumptions['desired_profit'])}",
                "status": "pass" if flip_base["meets_desired_profit"] else "fail",
                "detail": (
                    f"Base {_money(flip_base['profit'], 2)} · "
                    f"Best {_money(flip_best['profit'] if flip_best else None, 2)} · "
                    f"soovitud {_money(assumptions['desired_profit'])}."
                ),
            }
        )
        checks.append(
            {
                "id": "moa_flip",
                "label": "Ostuhind ≤ Flip Calc MAO",
                "status": "pass" if float(purchase) <= flip_base["moa"] else "fail",
                "detail": f"MAO {_money(flip_base['moa'])}; asking {_money(purchase)}.",
            }
        )

    if all_in_pct is not None:
        checks.append(
            {
                "id": "all_in",
                "label": "All-in ≤ 70% ARV",
                "status": (
                    "pass" if all_in_pct <= buy_box.max_all_in_pct_of_arv else "fail"
                ),
                "detail": f"Total costs {_money(all_in)} = {_pct(all_in_pct)} ARV-st.",
            }
        )
    else:
        checks.append(
            {
                "id": "all_in",
                "label": "All-in ≤ 70% ARV",
                "status": "unknown",
                "detail": "Vaja ostuhinda (lingist või PDF-ist).",
            }
        )

    if rehab_pct is not None:
        if rehab_pct <= 0.35:
            rehab_status = "pass"
        elif rehab_pct <= 0.45:
            rehab_status = "warn"
        else:
            rehab_status = "fail"
        checks.append(
            {
                "id": "rehab_size",
                "label": "Remont ≤ ~30–35% ostuhinnast",
                "status": rehab_status,
                "detail": f"Remont {_money(rehab)} = {_pct(rehab_pct)} ostuhinnast.",
            }
        )

    if flip_base:
        months = flip_base["holding_days"] / 30.0
        checks.append(
            {
                "id": "timeline",
                "label": f"Holding ≤ {buy_box.rehab_months_max:g} kuud",
                "status": "pass" if months <= buy_box.rehab_months_max else "fail",
                "detail": (
                    f"{flip_base['rehab_days']}p remont + "
                    f"{flip_base['market_days']}p turg = {flip_base['holding_days']}p."
                ),
            }
        )

    beds = filled.get("beds")
    baths = filled.get("baths")
    if beds is not None or baths is not None:
        beds_ok = beds is None or beds >= buy_box.preferred_beds_min
        baths_ok = baths is None or baths >= buy_box.preferred_baths_min
        checks.append(
            {
                "id": "type",
                "label": "Eelistatud 3/2+",
                "status": "pass" if beds_ok and baths_ok else "warn",
                "detail": f"{beds or '?'} bed / {baths or '?'} bath.",
            }
        )

    hard_nos = filled.get("hard_no_hits") or []
    checks.append(
        {
            "id": "hard_no",
            "label": "Hard no lipud",
            "status": "fail" if hard_nos else "pass",
            "detail": (
                f"Leitud: {', '.join(hard_nos)}"
                if hard_nos
                else "Flood zone / busy road / major structural ei leitud."
            ),
        }
    )

    if original_arv is not None:
        comps_status, comps_detail = (
            "warn",
            "ARV tuli allikast — kinnita sold comps eraldi.",
        )
    elif filled.get("arv") is not None:
        comps_status, comps_detail = (
            "warn",
            "ARV on hinnanguline (puudus allikast). Kinnita comps enne pakkumist.",
        )
    else:
        comps_status, comps_detail = "unknown", "ARV puudub."
    checks.append(
        {
            "id": "comps",
            "label": "Sold comps / ARV",
            "status": comps_status,
            "detail": comps_detail,
        }
    )

    fails = sum(1 for c in checks if c["status"] == "fail")
    warns = sum(1 for c in checks if c["status"] == "warn")

    verdict = "puudulik"
    verdict_label = "Andmed puudulikud"
    summary = (
        "Kleebi kuulutuse link (või lisa PDF). Miinimum: ostuhind. "
        "Flip Calc täidab holding/HM/müügikulud sheet’i vaikimisi."
    )

    if has_core and flip_base and all_in is not None:
        if fails == 0 and warns <= 1:
            verdict = "sobib"
            verdict_label = "Sobib flipiks"
            summary = (
                f"Total profit {_money(flip_base['profit'], 2)} "
                f"(soovitud {_money(assumptions['desired_profit'])}). "
                f"MAO {_money(flip_base['moa'])}. "
                f"Total costs {_money(all_in, 2)} · {_pct(all_in_pct)} ARV-st."
            )
        elif fails == 0:
            verdict = "piiriline"
            verdict_label = "Piiriline — kontrolli numbreid"
            summary = (
                f"Kasum {_money(flip_base['profit'], 2)}, "
                f"MAO {_money(flip_base['moa'])}. On hoiatusi (nt ARV/comps)."
            )
        elif flip_base["profit"] > 0:
            verdict = "piiriline"
            verdict_label = "Piiriline / praegu ei mahu"
            summary = (
                f"Kasum {_money(flip_base['profit'], 2)} vs soovitud "
                f"{_money(assumptions['desired_profit'])}. "
                f"MAO {_money(flip_base['moa'])}, asking {_money(purchase)}."
            )
        else:
            verdict = "ei_sobi"
            verdict_label = "Ei sobi flipiks"
            summary = (
                f"Kasum {_money(flip_base['profit'], 2)}, "
                f"MAO {_money(flip_base['moa'])}. Jäta vahele või lange hinda."
            )

    return {
        "inputs": {
            **filled,
            "closing": assumptions["closing_costs"],
            "holding": flip_base["holding_costs_and_fees"] if flip_base else None,
        },
        "assumptions": assumptions,
        "all_in": all_in,
        "mao_roadmap": mao_roadmap,
        "moa_flip": moa_flip,
        "mao": mao,
        "all_in_pct_of_arv": all_in_pct,
        "rehab_pct_of_purchase": rehab_pct,
        "flip_base": flip_base,
        "flip_best": flip_best,
        "verdict": verdict,
        "verdict_label": verdict_label,
        "summary": summary,
        "checks": checks,
    }


def format_underwrite_answer(question: str, result: dict[str, Any]) -> str:
    q = question.lower()
    lines: list[str] = []
    b = result.get("flip_base")
    a = result["assumptions"]

    lines.append(f"**{result['verdict_label']}**")
    lines.append("")
    lines.append(result["summary"])
    lines.append("")

    if b:
        lines.append("### Base case (Flip Calc)")
        lines.append(f"- Purchase price: −{_money(b['purchase'], 2)}")
        lines.append(f"- Rehab: −{_money(b['rehab'], 2)}")
        lines.append(
            f"- Holding costs & fees: −{_money(b['holding_costs_and_fees'], 2)}"
        )
        lines.append(f"- **Total costs: −{_money(b['total_costs'], 2)}**")
        lines.append(f"- Expected ARV: {_money(b['arv'], 2)}")
        lines.append(f"- Gross profit: {_money(b['gross_profit'], 2)}")
        lines.append(
            f"- Selling commission: −{_money(b['selling_commission_amount'], 2)}"
        )
        lines.append(
            f"- Closing + staging: −{_money(b['selling_closing_and_staging'], 2)}"
        )
        lines.append(f"- TRR buffer: −{_money(b['trr_buffer_amount'], 2)}")
        lines.append(f"- **Total selling costs: −{_money(b['sale_costs_total'], 2)}**")
        lines.append(f"- **Total profit: {_money(b['profit'], 2)}**")
        lines.append(f"- **MAO: {_money(b['moa'])}**")
        if result.get("flip_best"):
            lines.append(
                f"- Best case profit: {_money(result['flip_best']['profit'], 2)}"
            )
        lines.append("")
        lines.append(
            f"Holding {b['holding_days']}p ({b['rehab_days']}+{b['market_days']}) · "
            f"HM {_pct(a['hard_money_rate'])} / {_pct(a['hard_money_points'])} points"
        )

    lines.append("")
    lines.append("### Kontrollid")
    for check in result["checks"]:
        mark = {
            "pass": "PASS",
            "warn": "WARN",
            "fail": "FAIL",
            "unknown": "?",
        }.get(check["status"], "?")
        lines.append(f"- [{mark}] {check['label']}: {check['detail']}")

    if any(k in q for k in ("mao", "moa", "pakkum")):
        lines.append("")
        if result.get("mao") is not None:
            lines.append(f"Maksimumpakkumine (MAO): **{_money(result['mao'])}**.")
        else:
            lines.append(
                "MAO jaoks vaja ostuhinda + ARV/remonti (või vaikimisi hinnanguid)."
            )

    lines.append("")
    lines.append(
        "_Flip Calc (Value Add Investing) + 0→10 buy box. "
        "Hariduslik, mitte investeerimisnõuanne._"
    )
    return "\n".join(lines)


# Re-export for convenience
__all__ = [
    "extract_deal_inputs",
    "underwrite_deal",
    "format_underwrite_answer",
]
