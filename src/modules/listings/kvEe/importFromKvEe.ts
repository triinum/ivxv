import { enrichListing } from '../enrichListing';
import type { EnrichedListing } from '../types';
import { fetchKvEePage } from './fetchKvEePage';
import { parseKvEePaste } from './parseKvEePaste';
import { toApartmentListing } from './toApartmentListing';
import { parseKvEeUrl } from './url';

export type KvEeImportResult =
  | { status: 'imported'; deal: EnrichedListing }
  | {
      status: 'needs_html';
      url: string;
      listingId: string;
      message: string;
    };

/** Import one kv.ee listing from URL, optionally using user-pasted HTML. */
export async function importFromKvEe(
  url: string,
  pastedHtml?: string,
): Promise<KvEeImportResult> {
  const parsedUrl = parseKvEeUrl(url);

  if (pastedHtml && pastedHtml.trim().length > 0) {
    const raw = parseKvEePaste(parsedUrl.url, pastedHtml);
    return {
      status: 'imported',
      deal: enrichListing(toApartmentListing(raw)),
    };
  }

  const fetched = await fetchKvEePage(parsedUrl.url);
  if (fetched.ok) {
    const raw = parseKvEePaste(parsedUrl.url, fetched.html);
    return {
      status: 'imported',
      deal: enrichListing(toApartmentListing(raw)),
    };
  }

  return {
    status: 'needs_html',
    url: parsedUrl.url,
    listingId: parsedUrl.listingId,
    message:
      'kv.ee blokeeris serveripäringu (Cloudflare). Ava kuulutus brauseris, kopeeri lehe tekst/HTML ja kleebi siia.',
  };
}
