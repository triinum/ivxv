import assert from 'node:assert/strict';
import { enrichListings } from './enrichListing';
import {
  DEFAULT_LISTING_FILTERS,
  filterEnrichedListings,
  sortByScoreDesc,
} from './filterListings';
import { loadSampleListings } from './loadSampleListings';

const enriched = enrichListings(loadSampleListings());

assert.ok(enriched.length >= 8, 'expected sample listings');

const highScore = filterEnrichedListings(enriched, {
  ...DEFAULT_LISTING_FILTERS,
  minScore: 40,
});
assert.ok(highScore.every((item) => item.score.total >= 40));

const cheap = filterEnrichedListings(enriched, {
  ...DEFAULT_LISTING_FILTERS,
  maxPriceEur: 100000,
});
assert.ok(cheap.every((item) => item.listing.askingPriceEur <= 100000));

const sorted = sortByScoreDesc(enriched);
assert.ok(sorted[0].score.total >= sorted[sorted.length - 1].score.total);

console.log(`listings filter ok (${enriched.length} sample deals)`);
