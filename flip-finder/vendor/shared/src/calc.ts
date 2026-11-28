import type { Listing, RenoJob } from "./types";

export const OFFER_RATIO = 0.9;
/** Full gut renovation (ristrutturazione completa), urban Italy average. */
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
  return annuityPayment(price * LOAN_LTV, LOAN_RATE, LOAN_YEARS);
}

export function cashflow(
  rent: number,
  maintenance: number,
  loanPayment: number,
): number {
  return rent - maintenance - loanPayment;
}

export function defaultRenoJobs(area: number): RenoJob[] {
  return [
    {
      key: "ristrutturazione",
      label: "Ristrutturazione completa",
      enabled: true,
      amount: area * CAPITAL_RENO_PER_M2,
    },
    {
      key: "bagno",
      label: "Bagno",
      enabled: false,
      amount: 12000,
    },
    {
      key: "cucina",
      label: "Cucina",
      enabled: false,
      amount: 10000,
    },
    {
      key: "impianti",
      label: "Impianti (elettrico / idraulico)",
      enabled: false,
      amount: 15000,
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
    reno: defaultRenoJobs(listing.area),
  };
}
