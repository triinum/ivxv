import { z } from 'zod';

const kvEeHost = z
  .string()
  .url()
  .refine((value) => {
    try {
      const host = new URL(value).hostname.toLowerCase();
      return host === 'kv.ee' || host === 'www.kv.ee' || host.endsWith('.kv.ee');
    } catch {
      return false;
    }
  }, 'URL peab olema kv.ee kuulutus');

/** Accept only kv.ee listing URLs and extract a stable object id when present. */
export function parseKvEeUrl(raw: string): { url: string; listingId: string } {
  const url = kvEeHost.parse(raw.trim());
  const parsed = new URL(url);
  const fromPath = parsed.pathname.match(/(\d{5,})/);
  const fromQuery =
    parsed.searchParams.get('object_id') ??
    parsed.searchParams.get('id') ??
    parsed.searchParams.get('oid');
  const listingId = fromQuery ?? fromPath?.[1] ?? `url-${hashUrl(url)}`;
  return { url: parsed.toString(), listingId: `kv-${listingId}` };
}

function hashUrl(url: string): string {
  let hash = 0;
  for (let i = 0; i < url.length; i += 1) {
    hash = (hash * 31 + url.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
}
