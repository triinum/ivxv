/**
 * Flip Calc — Value Add Investing style flip underwriting.
 * Numbers calibrated to the sheet example:
 *   Purchase 95k + Rehab 50k + Holding&Fees 11,902.05 = Total Costs 156,902.05
 *   ARV 200k → Gross 43,097.95 − Sale 9,500 → Profit 33,597.95
 *   MAO ≈ 103,598 (at $25k desired profit)
 */

export type FlipCalcAssumptions = {
  closingCosts: number;
  rehabDays: number;
  marketDays: number;
  desiredProfit: number;
  monthlyInsurance: number;
  monthlyUtilities: number;
  monthlyTaxes: number;
  hardMoneyRate: number;
  hardMoneyPoints: number;
  hardMoneyFees: number;
  sellingCommission: number;
  sellingClosingCost: number;
  trrBuffer: number;
  staging: number;
};

/** Defaults taken from the Flip Calc sheet example. */
export const DEFAULT_FLIP_ASSUMPTIONS: FlipCalcAssumptions = {
  closingCosts: 2500,
  rehabDays: 60,
  marketDays: 90,
  desiredProfit: 25_000,
  monthlyInsurance: 200,
  monthlyUtilities: 200,
  monthlyTaxes: 200,
  hardMoneyRate: 0.07,
  hardMoneyPoints: 0.01,
  hardMoneyFees: 1500,
  sellingCommission: 0.03,
  sellingClosingCost: 1500,
  trrBuffer: 0.01,
  staging: 0,
};

export type FlipScenarioInputs = {
  purchase: number;
  arv: number;
  rehab: number;
  assumptions?: Partial<FlipCalcAssumptions>;
};

export type FlipScenarioResult = {
  label: "base" | "best";
  purchase: number;
  arv: number;
  rehab: number;
  rehabDays: number;
  marketDays: number;
  holdingDays: number;
  /** Closing + HM fees + points */
  purchaseClosingTotal: number;
  hardMoneyPointsAmount: number;
  monthlyHoldingFixed: number;
  holdingFixedTotal: number;
  hardMoneyInterest: number;
  /** Sheet line: Holding Costs & Fees (closing/HM + monthly + interest) */
  holdingCostsAndFees: number;
  /** Purchase + rehab + holdingCostsAndFees */
  totalCosts: number;
  sellingCommissionAmount: number;
  sellingClosingAndStaging: number;
  trrBufferAmount: number;
  saleCostsTotal: number;
  grossProfit: number;
  profit: number;
  profitAfterDesired: number;
  meetsDesiredProfit: boolean;
  /** Max allowable offer for desired profit (sheet-style). */
  moa: number;
};

function mergeAssumptions(
  partial?: Partial<FlipCalcAssumptions>,
): FlipCalcAssumptions {
  return { ...DEFAULT_FLIP_ASSUMPTIONS, ...partial };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function computeFlipScenario(
  inputs: FlipScenarioInputs,
  label: "base" | "best" = "base",
): FlipScenarioResult {
  const a = mergeAssumptions(inputs.assumptions);
  const holdingDays = a.rehabDays + a.marketDays;
  const monthsHeld = holdingDays / 30;

  // Points on full purchase + rehab (sheet: 1% × 145k = 1,450 → closing line 5,450)
  const hardMoneyPointsAmount = round2(
    (inputs.purchase + inputs.rehab) * a.hardMoneyPoints,
  );
  const purchaseClosingTotal = round2(
    a.closingCosts + a.hardMoneyFees + hardMoneyPointsAmount,
  );

  const monthlyHoldingFixed =
    a.monthlyInsurance + a.monthlyUtilities + a.monthlyTaxes;
  const holdingFixedTotal = round2(monthlyHoldingFixed * monthsHeld);

  // Interest on purchase + half rehab (draw schedule) → sheet 3,452.05
  const interestBasis = inputs.purchase + inputs.rehab / 2;
  const hardMoneyInterest = round2(
    interestBasis * a.hardMoneyRate * (holdingDays / 365),
  );

  const holdingCostsAndFees = round2(
    purchaseClosingTotal + holdingFixedTotal + hardMoneyInterest,
  );
  const totalCosts = round2(
    inputs.purchase + inputs.rehab + holdingCostsAndFees,
  );

  const sellingCommissionAmount = round2(inputs.arv * a.sellingCommission);
  const trrBufferAmount = round2(inputs.arv * a.trrBuffer);
  const sellingClosingAndStaging = round2(a.sellingClosingCost + a.staging);
  const saleCostsTotal = round2(
    sellingCommissionAmount + sellingClosingAndStaging + trrBufferAmount,
  );

  const grossProfit = round2(inputs.arv - totalCosts);
  const profit = round2(grossProfit - saleCostsTotal);
  const profitAfterDesired = round2(profit - a.desiredProfit);

  // Sheet MOA ≈ purchase + (profit − desiredProfit) = 103,597.95
  const moa = round2(inputs.purchase + profit - a.desiredProfit);

  return {
    label,
    purchase: inputs.purchase,
    arv: inputs.arv,
    rehab: inputs.rehab,
    rehabDays: a.rehabDays,
    marketDays: a.marketDays,
    holdingDays,
    purchaseClosingTotal,
    hardMoneyPointsAmount,
    monthlyHoldingFixed,
    holdingFixedTotal,
    hardMoneyInterest,
    holdingCostsAndFees,
    totalCosts,
    sellingCommissionAmount,
    sellingClosingAndStaging,
    trrBufferAmount,
    saleCostsTotal,
    grossProfit,
    profit,
    profitAfterDesired,
    meetsDesiredProfit: profit >= a.desiredProfit,
    moa,
  };
}

/** Best case: lighter rehab + shorter timeline. */
export function bestCaseFromBase(
  base: FlipScenarioInputs,
): FlipScenarioInputs {
  const a = mergeAssumptions(base.assumptions);
  return {
    purchase: base.purchase,
    arv: base.arv,
    rehab: round2(base.rehab * 0.85),
    assumptions: {
      ...a,
      rehabDays: Math.max(30, Math.round(a.rehabDays * 0.75)),
      marketDays: Math.max(45, Math.round(a.marketDays * 0.75)),
    },
  };
}

export function runFlipCalc(inputs: FlipScenarioInputs): {
  assumptions: FlipCalcAssumptions;
  base: FlipScenarioResult;
  best: FlipScenarioResult;
} {
  const assumptions = mergeAssumptions(inputs.assumptions);
  const base = computeFlipScenario({ ...inputs, assumptions }, "base");
  const best = computeFlipScenario(bestCaseFromBase(inputs), "best");
  return { assumptions, base, best };
}
