import {
  calculateMaxAllowableOfferEur,
  estimateArvEur,
  estimateRehabEur,
} from './maoCalculator';
import type { FlipListing, FlipScoreBreakdown } from './types';

const QUICK_SALE_KEYWORDS = [
  'kiire müük',
  'kiirelt',
  'läbirääkimistele',
  'hind kokkuleppel',
  'negotiable',
  'quick sale',
  'must sell',
];

function roundScore(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Profit (0–50): asking ≤ MAO → 50.
 * Asking up to 15% over MAO → linear 50→15.
 * Asking 15–30% over MAO → linear 15→0.
 * Beyond 30% over MAO → 0.
 */
export function scoreProfitPotential(
  askingPriceEur: number,
  maoEur: number,
): number {
  if (maoEur <= 0) return 0;
  if (askingPriceEur <= maoEur) return 50;

  const overRatio = askingPriceEur / maoEur - 1;
  if (overRatio <= 0.15) {
    return roundScore(50 - (overRatio / 0.15) * 35);
  }
  if (overRatio <= 0.3) {
    return roundScore(15 - ((overRatio - 0.15) / 0.15) * 15);
  }
  return 0;
}

export function scoreLiquidity(listing: FlipListing): number {
  let score = 0;
  if (listing.rooms === 2 || listing.rooms === 3) score += 10;
  if (listing.floor >= 2 && listing.floor <= 4) score += 5;
  const materialOk =
    listing.buildingMaterial === 'panel' || listing.buildingMaterial === 'brick';
  const yearOk = listing.yearBuilt >= 1970 && listing.yearBuilt <= 2015;
  if (materialOk && yearOk) score += 5;
  if (listing.hasBalcony) score += 5;
  return score;
}

export function scoreSellerMotivation(listing: FlipListing): number {
  let score = 0;
  if (listing.needsRenovation) score += 12;
  const text = listing.description.toLowerCase();
  if (QUICK_SALE_KEYWORDS.some((kw) => text.includes(kw))) score += 8;
  if (listing.fromOwner) score += 5;
  return score;
}

function mediumRehabMao(listing: FlipListing, renovatedSqmPriceEur: number): number {
  const arvEur = estimateArvEur(listing.areaSqm, renovatedSqmPriceEur);
  const rehabEur = estimateRehabEur(listing.areaSqm, 'medium');
  return calculateMaxAllowableOfferEur(
    arvEur,
    rehabEur,
    listing.holdingMonths,
    listing.targetProfitEur,
  );
}

export function calculateApartmentFlipScore(
  listing: FlipListing,
  renovatedSqmPriceEur: number,
): FlipScoreBreakdown {
  const maoEur = mediumRehabMao(listing, renovatedSqmPriceEur);
  const profitPotential = scoreProfitPotential(listing.askingPriceEur, maoEur);
  const liquidity = scoreLiquidity(listing);
  const sellerMotivation = scoreSellerMotivation(listing);
  const total = roundScore(profitPotential + liquidity + sellerMotivation);

  return { profitPotential, liquidity, sellerMotivation, total };
}
