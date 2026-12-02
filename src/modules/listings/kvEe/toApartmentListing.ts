import type { ApartmentListing } from '../types';
import {
  defaultRenovatedSqmPriceEur,
  defaultTargetProfitEur,
  inferRehabLevel,
} from './comps';
import { geocodeApprox } from './geocodeApprox';
import type { KvEeRawListing } from './rawSchema';

/** Map parsed kv.ee fields onto the platform ApartmentListing shape. */
export function toApartmentListing(raw: KvEeRawListing): ApartmentListing {
  const coords = geocodeApprox(raw.linn, raw.asum);
  const rehabLevel = inferRehabLevel(
    raw.needsRenovation,
    raw.askingPriceEur,
    raw.areaSqm,
  );

  return {
    id: raw.listingId,
    address: raw.address,
    asum: raw.asum,
    linn: raw.linn,
    maakond: raw.maakond,
    lat: coords.lat,
    lng: coords.lng,
    askingPriceEur: raw.askingPriceEur,
    areaSqm: raw.areaSqm,
    rooms: raw.rooms,
    floor: raw.floor,
    buildingMaterial: 'panel',
    yearBuilt: raw.yearBuilt ?? 1980,
    hasBalcony: raw.hasBalcony,
    needsRenovation: raw.needsRenovation,
    fromOwner: raw.fromOwner,
    description: raw.description,
    rehabLevel,
    renovatedSqmPriceEur: defaultRenovatedSqmPriceEur(raw.linn, raw.asum),
    targetProfitEur: defaultTargetProfitEur(raw.askingPriceEur),
    holdingMonths: 4,
  };
}
