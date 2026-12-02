import { apartmentListingArraySchema } from './schema';
import { SAMPLE_APARTMENT_LISTINGS } from './sampleData';
import type { ApartmentListing } from './types';

/** Validate demo listings with Zod before handing them to the UI. */
export function loadSampleListings(): ApartmentListing[] {
  return apartmentListingArraySchema.parse(SAMPLE_APARTMENT_LISTINGS);
}
