import {
  extractAreaSqm,
  extractFloor,
  extractPriceEur,
  extractRooms,
  extractYearBuilt,
  metaContent,
  stripTags,
} from './extractors';
import { parseLocation } from './parseLocation';
import { kvEeRawListingSchema, type KvEeRawListing } from './rawSchema';
import { parseKvEeUrl } from './url';

function titleFromHtml(html: string): string {
  return (
    metaContent(html, 'og:title') ??
    html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() ??
    'kv.ee kuulutus'
  );
}

function flagsFromText(text: string) {
  const lower = text.toLowerCase();
  return {
    fromOwner: /otse omanikult|omanikult|without broker|direct from owner/i.test(
      lower,
    ),
    needsRenovation: /renoveeri|remonti|vajab|renovation|korrastamist/i.test(
      lower,
    ),
    hasBalcony: /rõdu|balcony|terrass/i.test(lower),
  };
}

/** Parse a user-pasted kv.ee HTML or plain-text listing into raw fields. */
export function parseKvEePaste(url: string, paste: string): KvEeRawListing {
  const { url: sourceUrl, listingId } = parseKvEeUrl(url);
  const html = paste.trim();
  if (html.length < 40) {
    throw new Error('Kleebi kuulutuse HTML või nähtav tekst (liiga lühike).');
  }

  const title = titleFromHtml(html);
  const description =
    metaContent(html, 'og:description') ??
    metaContent(html, 'description') ??
    '';
  const text = `${title} ${description} ${stripTags(html)}`;
  const price = extractPriceEur(text);
  const areaSqm = extractAreaSqm(text);
  if (price === null || areaSqm === null) {
    throw new Error('Ei leidnud hinda või pinda — kontrolli kleebitud teksti.');
  }

  const location = parseLocation(text, title);
  const flags = flagsFromText(text);
  const yearBuilt = extractYearBuilt(text) ?? undefined;

  return kvEeRawListingSchema.parse({
    sourceUrl,
    listingId,
    address: location.address,
    asum: location.asum,
    linn: location.linn,
    maakond: location.maakond,
    askingPriceEur: price,
    areaSqm,
    rooms: extractRooms(text) ?? 2,
    floor: extractFloor(text) ?? 1,
    yearBuilt,
    description: description || text.slice(0, 280),
    ...flags,
  });
}
