import {
  calculateApartmentFlip,
  calculateApartmentFlipScore,
} from '@/modules/flipping';
import { toFlipListing } from './toFlipListing';
import type { ApartmentListing, EnrichedListing } from './types';

/** Run MAO + flip score for one listing via the flipping module. */
export function enrichListing(listing: ApartmentListing): EnrichedListing {
  const flip = calculateApartmentFlip({
    askingPriceEur: listing.askingPriceEur,
    areaSqm: listing.areaSqm,
    renovatedSqmPriceEur: listing.renovatedSqmPriceEur,
    rehabLevel: listing.rehabLevel,
    targetProfitEur: listing.targetProfitEur,
    holdingMonths: listing.holdingMonths,
  });

  const score = calculateApartmentFlipScore(
    toFlipListing(listing),
    listing.renovatedSqmPriceEur,
  );

  return { listing, flip, score };
}

export function enrichListings(
  listings: ApartmentListing[],
): EnrichedListing[] {
  return listings.map(enrichListing);
}
