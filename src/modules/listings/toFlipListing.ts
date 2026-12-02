import type { FlipListing } from '@/modules/flipping';
import type { ApartmentListing } from './types';

/** Map UI listing fields onto the flipping module's FlipListing shape. */
export function toFlipListing(listing: ApartmentListing): FlipListing {
  return {
    askingPriceEur: listing.askingPriceEur,
    areaSqm: listing.areaSqm,
    rooms: listing.rooms,
    floor: listing.floor,
    buildingMaterial: listing.buildingMaterial,
    yearBuilt: listing.yearBuilt,
    hasBalcony: listing.hasBalcony,
    needsRenovation: listing.needsRenovation,
    fromOwner: listing.fromOwner,
    description: listing.description,
    targetProfitEur: listing.targetProfitEur,
    holdingMonths: listing.holdingMonths,
  };
}
