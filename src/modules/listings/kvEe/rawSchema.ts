import { z } from 'zod';

/** Intermediate fields extracted from a pasted kv.ee page before enrichment. */
export const kvEeRawListingSchema = z.object({
  sourceUrl: z.string().url(),
  listingId: z.string().min(1),
  address: z.string().min(1),
  asum: z.string().min(1).default('Teadmata'),
  linn: z.string().min(1).default('Tallinn'),
  maakond: z.string().min(1).default('Harjumaa'),
  askingPriceEur: z.number().positive(),
  areaSqm: z.number().positive(),
  rooms: z.number().int().positive().default(2),
  floor: z.number().int().default(1),
  yearBuilt: z.number().int().min(1800).max(2100).optional(),
  description: z.string().default(''),
  fromOwner: z.boolean().default(false),
  needsRenovation: z.boolean().default(true),
  hasBalcony: z.boolean().default(false),
});

export type KvEeRawListing = z.infer<typeof kvEeRawListingSchema>;
