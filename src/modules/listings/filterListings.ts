import type { EnrichedListing, ListingFilters } from './types';
import type { RehabLevel } from '@/modules/flipping';

export const DEFAULT_LISTING_FILTERS: ListingFilters = {
  minPriceEur: 0,
  maxPriceEur: 500000,
  minAreaSqm: 0,
  maxAreaSqm: 200,
  rehabLevels: ['light', 'medium', 'full'],
  minRooms: 1,
  maxRooms: 5,
  minScore: 0,
};

function matchesRehab(
  level: RehabLevel,
  allowed: RehabLevel[],
): boolean {
  return allowed.length === 0 || allowed.includes(level);
}

function matchesPrice(asking: number, filters: ListingFilters): boolean {
  return asking >= filters.minPriceEur && asking <= filters.maxPriceEur;
}

function matchesArea(areaSqm: number, filters: ListingFilters): boolean {
  return areaSqm >= filters.minAreaSqm && areaSqm <= filters.maxAreaSqm;
}

function matchesRooms(rooms: number, filters: ListingFilters): boolean {
  return rooms >= filters.minRooms && rooms <= filters.maxRooms;
}

/** Pure filter over enriched listings (score already computed). */
export function filterEnrichedListings(
  items: EnrichedListing[],
  filters: ListingFilters,
): EnrichedListing[] {
  return items.filter((item) => {
    const { listing, score } = item;
    if (!matchesPrice(listing.askingPriceEur, filters)) return false;
    if (!matchesArea(listing.areaSqm, filters)) return false;
    if (!matchesRooms(listing.rooms, filters)) return false;
    if (!matchesRehab(listing.rehabLevel, filters.rehabLevels)) return false;
    if (score.total < filters.minScore) return false;
    return true;
  });
}

export function sortByScoreDesc(items: EnrichedListing[]): EnrichedListing[] {
  return [...items].sort((a, b) => b.score.total - a.score.total);
}
