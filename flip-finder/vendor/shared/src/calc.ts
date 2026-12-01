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

export function netYield(rent: number, price: number): number | null {
  if (!price) return null;
  return (rent * 12 * (1 - YIELD_RESERVE)) / (price * (1 + ACQUISITION_COST));
}

export function paybackYears(rent: number, price: number): number | null {
  const annual = rent * 12;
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

export function cashflow(
  rent: number,
  maintenance: number,
  loanPayment: number,
): number {
  return rent - maintenance - loanPayment;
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
