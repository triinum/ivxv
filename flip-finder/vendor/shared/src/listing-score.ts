import {
  cashflow,
  defaultLoanPayment,
  defaultRenoJobs,
  monthlyRent,
  netYield,
  noiAnnual,
  offerPrice,
  profitAfterReno,
  selectedRenoTotal,
  VACANCY_RATE,
} from "./calc";
import { estimateArv, omiBandForListing } from "./omi-bands";
import type { Listing } from "./types";

/** Net yield ≥ 6% counts as a good income deal. */
export const GOOD_NET_YIELD = 0.06;
/** Net yield ≥ 8% + positive cashflow = standout. */
export const STRONG_NET_YIELD = 0.08;
/** Flip residual after reno that still looks worthwhile. */
export const GOOD_FLIP_PROFIT = 8_000;

export type ListingProfitTier = "strong" | "good" | "ok" | "weak";

export type ListingProfitSnapshot = {
  listing: Listing;
  rentPerM2: number;
  rentMonthly: number;
  /** Annual rent after 15% reserve. */
  netAnnual: number;
  netYield: number | null;
  cashflowMonthly: number;
  offer: number;
  renoTotal: number;
  arv: number;
  /** ARV − offer − reno (flip residual). */
  flipProfit: number | null;
  tier: ListingProfitTier;
  /** Sort key — higher is better. */
  rankScore: number;
  badge: string | null;
};

function tierOf(s: {
  netYield: number | null;
  cashflowMonthly: number;
  flipProfit: number | null;
  renovateFocus: boolean;
}): ListingProfitTier {
  const y = s.netYield ?? 0;
  const flipOk = s.flipProfit != null && s.flipProfit >= GOOD_FLIP_PROFIT;
  const flipBad = s.flipProfit != null && s.flipProfit < 0;

  if (s.renovateFocus) {
    if (flipOk && y >= GOOD_NET_YIELD) return "strong";
    if (flipOk || y >= STRONG_NET_YIELD) return "good";
    if (flipBad && y < GOOD_NET_YIELD) return "weak";
    if (y >= GOOD_NET_YIELD) return "good";
    return "ok";
  }

  if (y >= STRONG_NET_YIELD && s.cashflowMonthly > 50) return "strong";
  if (y >= GOOD_NET_YIELD && s.cashflowMonthly >= 0) return "good";
  if (y > 0 && s.cashflowMonthly >= 0) return "ok";
  return "weak";
}

/**
 * Quick profit snapshot for ranking search results (no LLM).
 * Uses wish rent if set, otherwise OMI regional mid rent.
 */
export function listingProfitSnapshot(
  listing: Listing,
  opts?: { rentPerM2?: number; renovateFocus?: boolean },
): ListingProfitSnapshot {
  const band = omiBandForListing(listing);
  const rentPerM2 =
    opts?.rentPerM2 && opts.rentPerM2 > 0
      ? opts.rentPerM2
      : (band.rentMin + band.rentMax) / 2;
  const rentMonthly = monthlyRent(listing.area, rentPerM2);
  const ny = netYield(rentMonthly, listing.price, {
    vacancyRate: VACANCY_RATE,
    maintenance: 0,
  });
  const loan = defaultLoanPayment(listing.price);
  const flow = cashflow(rentMonthly, 0, loan, VACANCY_RATE);
  const offer = offerPrice(listing.price);
  const renoJobs = defaultRenoJobs(listing.area, listing.region ?? band.region);
  const renoTotal = listing.needsRenovation
    ? selectedRenoTotal(renoJobs)
    : 0;
  const arv = estimateArv(listing, {
    afterReno: Boolean(listing.needsRenovation) || renoTotal > 0,
    band,
  }).arv;
  const flipProfit = profitAfterReno(arv, offer, renoTotal);
  const renovateFocus =
    opts?.renovateFocus ?? Boolean(listing.needsRenovation);
  const tier = tierOf({
    netYield: ny,
    cashflowMonthly: flow,
    flipProfit,
    renovateFocus,
  });

  const netAnnual = noiAnnual(rentMonthly, 0, VACANCY_RATE);
  const yieldScore = (ny ?? 0) * 1000;
  const flipScore =
    flipProfit != null ? Math.max(-50, Math.min(80, flipProfit / 1000)) : 0;
  const tierBonus =
    tier === "strong" ? 200 : tier === "good" ? 100 : tier === "ok" ? 20 : 0;
  const rankScore = tierBonus + yieldScore + flipScore - listing.price / 100_000;

  const badge =
    tier === "strong"
      ? "Tugev neto"
      : tier === "good"
        ? "Hea neto"
        : null;

  return {
    listing,
    rentPerM2,
    rentMonthly,
    netAnnual,
    netYield: ny,
    cashflowMonthly: flow,
    offer,
    renoTotal,
    arv,
    flipProfit,
    tier,
    rankScore,
    badge,
  };
}

/** Rank listings so strong/good net-profit deals float to the top. */
export function rankListingsByProfit(
  listings: Listing[],
  opts?: { rentPerM2?: number; renovateFocus?: boolean },
): ListingProfitSnapshot[] {
  return listings
    .map((listing) => listingProfitSnapshot(listing, opts))
    .sort((a, b) => b.rankScore - a.rankScore);
}
