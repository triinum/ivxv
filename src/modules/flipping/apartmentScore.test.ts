import { calculateApartmentFlipScore, scoreProfitPotential } from './apartmentScore';
import type { FlipListing } from './types';

function assertClose(actual: number, expected: number, label: string): void {
  const delta = Math.abs(actual - expected);
  if (delta > 0.05) {
    throw new Error(`${label}: expected ${expected}, got ${actual}`);
  }
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

assert(scoreProfitPotential(100_000, 100_000) === 50, 'at MAO → 50');
assert(scoreProfitPotential(90_000, 100_000) === 50, 'under MAO → 50');
assertClose(scoreProfitPotential(115_000, 100_000), 15, '15% over → 15');
assertClose(scoreProfitPotential(107_500, 100_000), 32.5, '7.5% over midpoint');
assert(scoreProfitPotential(130_000, 100_000) === 0, '30% over → 0');
assert(scoreProfitPotential(140_000, 100_000) === 0, 'beyond 30% → 0');

const listing: FlipListing = {
  askingPriceEur: 95_000,
  areaSqm: 45,
  rooms: 2,
  floor: 3,
  buildingMaterial: 'panel',
  yearBuilt: 1985,
  hasBalcony: true,
  needsRenovation: true,
  fromOwner: true,
  description: 'Korralik 2-toaline. Kiire müük, hind kokkuleppel.',
  targetProfitEur: 15_000,
  holdingMonths: 4,
};

const score = calculateApartmentFlipScore(listing, 3_200);

// Liquidity: 2 rooms + floor 2–4 + panel 1970–2015 + balcony = 25
assert(score.liquidity === 25, `liquidity expected 25, got ${score.liquidity}`);

// Motivation: needs reno + quick keywords + owner = 25
assert(
  score.sellerMotivation === 25,
  `sellerMotivation expected 25, got ${score.sellerMotivation}`,
);

// Asking 95k is below medium-rehab MAO (~98.8k) → profit 50
assert(score.profitPotential === 50, `profit expected 50, got ${score.profitPotential}`);
assert(score.total === 100, `total expected 100, got ${score.total}`);

const expensive: FlipListing = {
  ...listing,
  askingPriceEur: 130_000,
  description: 'Ilus korter kesklinnas',
  needsRenovation: false,
  fromOwner: false,
  rooms: 1,
  floor: 1,
  hasBalcony: false,
  buildingMaterial: 'wood',
  yearBuilt: 1960,
};

const low = calculateApartmentFlipScore(expensive, 3_200);
assert(low.profitPotential === 0, 'expensive listing profit → 0');
assert(low.liquidity === 0, 'poor liquidity → 0');
assert(low.sellerMotivation === 0, 'no motivation signals → 0');
assert(low.total === 0, 'total → 0');

console.log('apartmentScore.test.ts: all assertions passed');
console.log(JSON.stringify({ goodDeal: score, poorDeal: low }, null, 2));
