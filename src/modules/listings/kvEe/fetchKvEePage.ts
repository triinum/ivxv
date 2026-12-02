export type KvEeFetchResult =
  | { ok: true; html: string }
  | { ok: false; reason: 'cloudflare' | 'http' | 'network'; status?: number };

/**
 * Best-effort server fetch of a single kv.ee page.
 * Cloudflare often blocks datacenter IPs — callers must support HTML paste.
 */
export async function fetchKvEePage(url: string): Promise<KvEeFetchResult> {
  try {
    const response = await fetch(url, {
      headers: {
        'user-agent':
          'Mozilla/5.0 (compatible; Flipkaart/0.1; +https://localhost)',
        accept: 'text/html,application/xhtml+xml',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(12_000),
    });
    const html = await response.text();
    if (/cf-mitigated|just a moment|tuvastas võimaliku tõrke/i.test(html)) {
      return { ok: false, reason: 'cloudflare', status: response.status };
    }
    if (!response.ok) {
      return { ok: false, reason: 'http', status: response.status };
    }
    return { ok: true, html };
  } catch {
    return { ok: false, reason: 'network' };
  }
}
