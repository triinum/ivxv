import type {
  FlipCalculatorInput,
  FlipCalculatorResult,
  RehabLevel,
} from './types';

/** Estonian rehab base costs (€/m²) before the 10% contingency buffer. */
export const REHAB_COST_EUR_PER_SQM: Record<RehabLevel, number> = {
  light: 250,
  medium: 520,
  full: 800,
};

const NOTARY_RATE = 0.015;
const HOLDING_COST_EUR_PER_MONTH = 250;
const REHAB_BUFFER = 1.1;

/** Round to nearest cent for stable EUR money values. */
export function roundEur(value: number): number {
  return Math.round(value * 100) / 100;
}

export function estimateArvEur(
  areaSqm: number,
  renovatedSqmPriceEur: number,
): number {
  return roundEur(areaSqm * renovatedSqmPriceEur);
}

export function estimateRehabEur(
  areaSqm: number,
  rehabLevel: RehabLevel,
): number {
  return roundEur(areaSqm * REHAB_COST_EUR_PER_SQM[rehabLevel] * REHAB_BUFFER);
}

export function estimateHoldingCostEur(holdingMonths: number): number {
  return roundEur(holdingMonths * HOLDING_COST_EUR_PER_MONTH);
}

/** Buy + sell notary (~1.5% each) plus monthly holding costs. */
export function estimateHoldingAndClosingEur(
  buyPriceEur: number,
  arvEur: number,
  holdingMonths: number,
): number {
  const notaryEur = NOTARY_RATE * (buyPriceEur + arvEur);
  return roundEur(estimateHoldingCostEur(holdingMonths) + notaryEur);
}

/**
 * MAO solves for buy price B where:
 * ARV - B - rehab - holding - 1.5%·B - 1.5%·ARV = targetProfit
 * ⇒ B = (ARV·0.985 - rehab - holding - targetProfit) / 1.015
 */
export function calculateMaxAllowableOfferEur(
  arvEur: number,
  totalRehabEur: number,
  holdingMonths: number,
  targetProfitEur: number,
): number {
  const holdingEur = estimateHoldingCostEur(holdingMonths);
  const numerator =
    arvEur * (1 - NOTARY_RATE) - totalRehabEur - holdingEur - targetProfitEur;
  return roundEur(numerator / (1 + NOTARY_RATE));
}

export function calculateApartmentFlip(
  input: FlipCalculatorInput,
): FlipCalculatorResult {
  const arvEur = estimateArvEur(input.areaSqm, input.renovatedSqmPriceEur);
  const totalRehabEur = estimateRehabEur(input.areaSqm, input.rehabLevel);
  const holdingAndClosingCostsEur = estimateHoldingAndClosingEur(
    input.askingPriceEur,
    arvEur,
    input.holdingMonths,
  );
  const maxAllowableOfferEur = calculateMaxAllowableOfferEur(
    arvEur,
    totalRehabEur,
    input.holdingMonths,
    input.targetProfitEur,
  );
  const investedEur =
    input.askingPriceEur + totalRehabEur + holdingAndClosingCostsEur;
  const potentialProfitEur = roundEur(arvEur - investedEur);
  const roiPercent =
    investedEur === 0 ? 0 : roundEur((potentialProfitEur / investedEur) * 100);

  return {
    arvEur,
    totalRehabEur,
    holdingAndClosingCostsEur,
    maxAllowableOfferEur,
    potentialProfitEur,
    roiPercent,
  };
}
