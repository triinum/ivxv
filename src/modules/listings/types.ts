import type {
  BuildingMaterial,
  FlipCalculatorResult,
  FlipScoreBreakdown,
  RehabLevel,
} from '@/modules/flipping';

/** Sample / imported apartment listing for the deal map. */
export interface ApartmentListing {
  id: string;
  address: string;
  asum: string;
  linn: string;
  maakond: string;
  lat: number;
  lng: number;
  askingPriceEur: number;
  areaSqm: number;
  rooms: number;
  floor: number;
  buildingMaterial: BuildingMaterial;
  yearBuilt: number;
  hasBalcony: boolean;
  needsRenovation: boolean;
  fromOwner: boolean;
  description: string;
  rehabLevel: RehabLevel;
  renovatedSqmPriceEur: number;
  targetProfitEur: number;
  holdingMonths: number;
}

export interface ListingFilters {
  minPriceEur: number;
  maxPriceEur: number;
  minAreaSqm: number;
  maxAreaSqm: number;
  rehabLevels: RehabLevel[];
  minRooms: number;
  maxRooms: number;
  minScore: number;
}

export interface EnrichedListing {
  listing: ApartmentListing;
  flip: FlipCalculatorResult;
  score: FlipScoreBreakdown;
}
