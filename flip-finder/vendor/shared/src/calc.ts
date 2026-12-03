import type { Listing, RenoJob } from "./types";
import { capitalRenoPerM2ForRegion } from "./prezzari-regionali";

export const OFFER_RATIO = 0.9;
/**
 * Full gut renovation (ristrutturazione completa) baseline €/m² before
 * regional Prezzario Regionale scaling. Prefer capitalRenoPerM2ForRegion().
 */
export const CAPITAL_RENO_PER_M2 = 900;
export const LOAN_LTV = 0.7;
export const LOAN_RATE = 0.04;
export const LOAN_YEARS = 25;
/**
 * Default vacancy during hold / rental (Italy residential).
 * Replaces the old flat YIELD_RESERVE for operating math.
 */
export const VACANCY_RATE = 0.05;
/**
 * @deprecated Prefer VACANCY_RATE + explicit maintenance €/month.
 * Kept as a coarse fallback (= vacancy + opex lump) for older call sites.
 */
export const YIELD_RESERVE = 0.15;
/**
 * Investor / second-home purchase costs in Italy:
 * imposta di registro ~9% + notary ~1–2% ≈ 10%.
 */
export const ACQUISITION_COST = 0.1;

export function monthlyRent(area: number, rentPerM2: number): number {
  return area * rentPerM2;
}

export function offerPrice(price: number): number {
  return price * OFFER_RATIO;
}

export function profitIfArv(arv: number | null, offer: number): number | null {
  if (arv == null || !Number.isFinite(arv)) return null;
  return arv - offer;
}

export function grossYield(rent: number, price: number): number | null {
  if (!price) return null;
  return (rent * 12) / price;
}

/** Contract rent after vacancy (empty months / turnover). */
export function effectiveGrossRent(
  rent: number,
  vacancyRate: number = VACANCY_RATE,
): number {
  const v = Math.min(1, Math.max(0, vacancyRate || 0));
  return Math.max(0, rent) * (1 - v);
}

/**
 * Monthly NOI before debt: rent × (1 − vacancy) − maintenance (spese / hooldus).
 */
export function operatingIncomeMonthly(
  rent: number,
  maintenance: number = 0,
  vacancyRate: number = VACANCY_RATE,
): number {
  return effectiveGrossRent(rent, vacancyRate) - Math.max(0, maintenance || 0);
}

export function noiAnnual(
  rent: number,
  maintenance: number = 0,
  vacancyRate: number = VACANCY_RATE,
): number {
  return operatingIncomeMonthly(rent, maintenance, vacancyRate) * 12;
}

/**
 * Net yield on all-in purchase: annual NOI / (price × (1 + closing)).
 * Pass maintenance (€/kuu) and vacancy so hold-period opex is in the yield.
 */
export function netYield(
  rent: number,
  price: number,
  opts?: {
    vacancyRate?: number;
    maintenance?: number;
    acquisitionCostRatio?: number;
  },
): number | null {
  if (!price) return null;
  const annual = noiAnnual(
    rent,
    opts?.maintenance ?? 0,
    opts?.vacancyRate ?? VACANCY_RATE,
  );
  const closing = opts?.acquisitionCostRatio ?? ACQUISITION_COST;
  return annual / (price * (1 + closing));
}

export function paybackYears(
  rent: number,
  price: number,
  opts?: { vacancyRate?: number; maintenance?: number },
): number | null {
  const annual = noiAnnual(
    rent,
    opts?.maintenance ?? 0,
    opts?.vacancyRate ?? VACANCY_RATE,
  );
  if (!annual) return null;
  return price / annual;
}

export function annuityPayment(
  principal: number,
  annualRate: number,
  years: number,
): number {
  const n = years * 12;
  const r = annualRate / 12;
  if (r === 0) return principal / n;
  return (principal * r * (1 + r) ** n) / ((1 + r) ** n - 1);
}

export function defaultLoanPayment(price: number): number {
  return loanPaymentFor(price, LOAN_LTV, LOAN_RATE, LOAN_YEARS);
}

export function loanPrincipal(
  purchasePrice: number,
  ltv: number = LOAN_LTV,
): number {
  if (!Number.isFinite(purchasePrice) || purchasePrice <= 0) return 0;
  const share = Math.min(1, Math.max(0, ltv));
  return Math.round(purchasePrice * share);
}

export function loanPaymentFor(
  purchasePrice: number,
  ltv: number = LOAN_LTV,
  annualRate: number = LOAN_RATE,
  years: number = LOAN_YEARS,
): number {
  return annuityPayment(loanPrincipal(purchasePrice, ltv), annualRate, years);
}

export function downPayment(
  purchasePrice: number,
  financed: number,
): number {
  return Math.max(0, Math.round(purchasePrice) - Math.round(financed));
}

/** Own cash to close: down payment + closing costs + rehab. */
export function cashNeeded(input: {
  purchasePrice: number;
  financed: number;
  purchaseCosts: number;
  rehabCosts: number;
}): number {
  return (
    downPayment(input.purchasePrice, input.financed) +
    Math.max(0, input.purchaseCosts) +
    Math.max(0, input.rehabCosts)
  );
}

/** NOI / property value (before debt service). */
export function capRate(
  noiAnnual: number,
  propertyValue: number,
): number | null {
  if (!propertyValue || !Number.isFinite(propertyValue)) return null;
  return noiAnnual / propertyValue;
}

/** Annual cash flow / cash invested. */
export function cashOnCash(
  annualCashFlow: number,
  cashInvested: number,
): number | null {
  if (!cashInvested || !Number.isFinite(cashInvested)) return null;
  return annualCashFlow / cashInvested;
}

/**
 * Monthly cash flow while rented:
 * rent × (1 − vacancy) − maintenance − loan payment.
 */
export function cashflow(
  rent: number,
  maintenance: number,
  loanPayment: number,
  vacancyRate: number = VACANCY_RATE,
): number {
  return (
    operatingIncomeMonthly(rent, maintenance, vacancyRate) - loanPayment
  );
}

export function defaultRenoJobs(
  area: number,
  region?: string | null,
): RenoJob[] {
  const perM2 = capitalRenoPerM2ForRegion(region);
  const regionIndex = perM2 / CAPITAL_RENO_PER_M2;
  return [
    {
      key: "ristrutturazione",
      label: "Ristrutturazione completa",
      enabled: true,
      amount: Math.round(area * perM2),
    },
    {
      key: "bagno",
      label: "Bagno",
      enabled: false,
      amount: Math.round(12000 * regionIndex),
    },
    {
      key: "cucina",
      label: "Cucina",
      enabled: false,
      amount: Math.round(10000 * regionIndex),
    },
    {
      key: "impianti",
      label: "Impianti (elettrico / idraulico)",
      enabled: false,
      amount: Math.round(15000 * regionIndex),
    },
  ];
}

export function selectedRenoTotal(jobs: RenoJob[]): number {
  return jobs.filter((j) => j.enabled).reduce((sum, j) => sum + j.amount, 0);
}

export function profitAfterReno(
  arv: number | null,
  offer: number,
  renoTotal: number,
): number | null {
  if (arv == null || !Number.isFinite(arv)) return null;
  return arv - offer - renoTotal;
}

export function analysisBase(listing: Listing, rentPerM2: number) {
  const rent = monthlyRent(listing.area, rentPerM2);
  const offer = offerPrice(listing.price);
  const loan = defaultLoanPayment(listing.price);
  return {
    rent,
    offer,
    loan,
    gross: grossYield(rent, listing.price),
    net: netYield(rent, listing.price),
    payback: paybackYears(rent, listing.price),
    reno: defaultRenoJobs(listing.area, listing.region),
  };
}
