/** Shared EUR-denominated types for Estonian apartment flip math. */

export type RehabLevel = 'light' | 'medium' | 'full';

export type BuildingMaterial = 'panel' | 'brick' | 'wood' | 'other';

export interface FlipCalculatorInput {
  askingPriceEur: number;
  areaSqm: number;
  renovatedSqmPriceEur: number;
  rehabLevel: RehabLevel;
  targetProfitEur: number;
  holdingMonths: number;
}

export interface FlipCalculatorResult {
  arvEur: number;
  totalRehabEur: number;
  holdingAndClosingCostsEur: number;
  maxAllowableOfferEur: number;
  potentialProfitEur: number;
  roiPercent: number;
}

export interface FlipListing {
  askingPriceEur: number;
  areaSqm: number;
  rooms: number;
  floor: number;
  buildingMaterial: BuildingMaterial;
  yearBuilt: number;
  hasBalcony: boolean;
  needsRenovation: boolean;
  fromOwner: boolean;
  /** Free-text listing description used for motivation keyword checks. */
  description: string;
  targetProfitEur: number;
  holdingMonths: number;
}

export interface FlipScoreBreakdown {
  profitPotential: number;
  liquidity: number;
  sellerMotivation: number;
  total: number;
}
