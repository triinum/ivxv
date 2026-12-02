import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { enrichListing } from '../enrichListing';
import { parseKvEePaste } from './parseKvEePaste';
import { toApartmentListing } from './toApartmentListing';
import { parseKvEeUrl } from './url';

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, 'fixtures/samplePaste.html'), 'utf8');
const url = 'https://www.kv.ee/korter-mustamae-tee-52-3456789';

const parsedUrl = parseKvEeUrl(url);
assert.equal(parsedUrl.listingId, 'kv-3456789');

const raw = parseKvEePaste(url, html);
assert.equal(raw.askingPriceEur, 101500);
assert.equal(raw.areaSqm, 53);
assert.equal(raw.rooms, 2);
assert.equal(raw.floor, 3);
assert.equal(raw.linn, 'Tallinn');
assert.equal(raw.asum, 'Mustamäe');
assert.equal(raw.fromOwner, true);
assert.equal(raw.hasBalcony, true);

const deal = enrichListing(toApartmentListing(raw));
assert.ok(deal.flip.maxAllowableOfferEur > 0);
assert.ok(deal.score.total >= 0);

console.log('parseKvEePaste.test.ts: ok', {
  id: deal.listing.id,
  mao: deal.flip.maxAllowableOfferEur,
  score: deal.score.total,
});
