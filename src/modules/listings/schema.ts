import { z } from 'zod';

const rehabLevelSchema = z.enum(['light', 'medium', 'full']);
const buildingMaterialSchema = z.enum(['panel', 'brick', 'wood', 'other']);

/** Zod schema for external/sample apartment listing payloads. */
export const apartmentListingSchema = z.object({
  id: z.string().min(1),
  address: z.string().min(1),
  asum: z.string().min(1),
  linn: z.string().min(1),
  maakond: z.string().min(1),
  lat: z.number().min(57).max(60),
  lng: z.number().min(21).max(29),
  askingPriceEur: z.number().positive(),
  areaSqm: z.number().positive(),
  rooms: z.number().int().positive(),
  floor: z.number().int(),
  buildingMaterial: buildingMaterialSchema,
  yearBuilt: z.number().int().min(1800).max(2100),
  hasBalcony: z.boolean(),
  needsRenovation: z.boolean(),
  fromOwner: z.boolean(),
  description: z.string(),
  rehabLevel: rehabLevelSchema,
  renovatedSqmPriceEur: z.number().positive(),
  targetProfitEur: z.number().nonnegative(),
  holdingMonths: z.number().positive(),
});

export const apartmentListingArraySchema = z.array(apartmentListingSchema);
