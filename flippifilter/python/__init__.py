"""Flippifilter calculation package (Flip Calc + buy box underwriting)."""

from .flip_calc import DEFAULT_FLIP_ASSUMPTIONS, compute_flip_scenario, run_flip_calc
from .underwrite import extract_deal_inputs, format_underwrite_answer, underwrite_deal

__all__ = [
    "DEFAULT_FLIP_ASSUMPTIONS",
    "compute_flip_scenario",
    "run_flip_calc",
    "extract_deal_inputs",
    "underwrite_deal",
    "format_underwrite_answer",
]
