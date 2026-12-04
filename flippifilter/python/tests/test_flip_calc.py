"""Sheet calibration + underwrite smoke tests."""

from __future__ import annotations

import unittest

from python.extract import extract_deal_inputs
from python.flip_calc import compute_flip_scenario, run_flip_calc
from python.underwrite import format_underwrite_answer, underwrite_deal


class FlipCalcSheetTest(unittest.TestCase):
    def test_sheet_base_case_numbers(self) -> None:
        result = compute_flip_scenario(
            purchase=95_000,
            arv=200_000,
            rehab=50_000,
        )
        self.assertEqual(result.holding_costs_and_fees, 11_902.05)
        self.assertEqual(result.total_costs, 156_902.05)
        self.assertEqual(result.gross_profit, 43_097.95)
        self.assertEqual(result.sale_costs_total, 9_500.0)
        self.assertEqual(result.profit, 33_597.95)
        self.assertAlmostEqual(result.moa, 103_597.95, places=2)
        self.assertEqual(result.purchase_closing_total, 5_450.0)
        self.assertEqual(result.holding_days, 150)

    def test_run_flip_calc_has_best_case(self) -> None:
        out = run_flip_calc(95_000, 200_000, 50_000)
        self.assertIn("base", out)
        self.assertIn("best", out)
        self.assertGreater(out["best"]["profit"], out["base"]["profit"])


class ExtractAndUnderwriteTest(unittest.TestCase):
    SAMPLE = """
    Asking price: $95,000
    ARV sold comps: $200,000
    Rehab base case: $50,000
    Hard money interest rate: 7%
    Hard money points: 1%
    Hard money fees: $1,500
    Buy-side closing costs: $2,500
    Selling commission: 3%
    TRR buffer: 1%
    Selling closing cost: $1,500
    Base case desired profit: $25,000
    Time until rehab complete: 60 days
    Time on market listing + contract: 90
    Monthly insurance: $200
    Monthly utilities: $200
    Monthly taxes: $200
    3 bed / 2 bath
    Notes: not flood zone
    """

    def test_percent_parsing(self) -> None:
        inputs = extract_deal_inputs(self.SAMPLE)
        self.assertEqual(inputs["hard_money_points"], 0.01)
        self.assertEqual(inputs["hard_money_rate"], 0.07)
        self.assertEqual(inputs["trr_buffer"], 0.01)
        self.assertEqual(inputs["selling_commission"], 0.03)
        self.assertEqual(inputs["market_days"], 90)
        self.assertEqual(inputs["hard_no_hits"], [])

    def test_underwrite_matches_sheet(self) -> None:
        result = underwrite_deal(extract_deal_inputs(self.SAMPLE))
        base = result["flip_base"]
        assert base is not None
        self.assertEqual(base["holding_costs_and_fees"], 11_902.05)
        self.assertEqual(base["profit"], 33_597.95)
        self.assertAlmostEqual(base["moa"], 103_597.95, places=2)
        answer = format_underwrite_answer("Kas see sobib flipiks?", result)
        self.assertIn("MAO", answer)
        self.assertIn("Total profit", answer)


if __name__ == "__main__":
    unittest.main()
