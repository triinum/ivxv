import { filterInbox } from "./filter-listings";
import {
  rankListingsByProfit,
  type ListingProfitSnapshot,
  type ListingProfitTier,
} from "./listing-score";
import type { Listing, Wish } from "./types";

const TIER_RANK: Record<ListingProfitTier, number> = {
  strong: 3,
  good: 2,
  ok: 1,
  weak: 0,
};

export type NotifyMinTier = "strong" | "good" | "ok";

export function tierMeetsMinimum(
  tier: ListingProfitTier,
  minTier: NotifyMinTier,
): boolean {
  return TIER_RANK[tier] >= TIER_RANK[minTier];
}

/**
 * Filter + rank inbox listings for a saved wish, keeping only deals
 * at/above the notification quality floor.
 */
export function matchListingsForNotify(
  listings: Listing[],
  wish: Wish,
  opts?: { minTier?: NotifyMinTier },
): ListingProfitSnapshot[] {
  const minTier = opts?.minTier ?? "good";
  const filtered = filterInbox(listings, wish);
  return rankListingsByProfit(filtered, {
    rentPerM2: wish.rentPerM2,
    renovateFocus: wish.renovate,
  }).filter((row) => tierMeetsMinimum(row.tier, minTier));
}

export function notifyTitleForMatch(row: ListingProfitSnapshot): string {
  const badge = row.badge ? `${row.badge}: ` : "";
  return `${badge}${row.listing.address}`;
}

export function notifyBodyForMatch(row: ListingProfitSnapshot): string {
  const yieldLabel =
    row.netYield != null
      ? `${(row.netYield * 100).toLocaleString("et-EE", { maximumFractionDigits: 1 })}% neto`
      : "neto n/a";
  const flow = `${Math.round(row.cashflowMonthly).toLocaleString("et-EE")} €/kuu`;
  return `${row.listing.price.toLocaleString("et-EE")} € · ${yieldLabel} · ${flow}`;
}
