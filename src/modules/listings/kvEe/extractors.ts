/** Pure string extractors for kv.ee pasted HTML/text — no network. */

export function stripTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&euro;/gi, '€')
    .replace(/\s+/g, ' ')
    .trim();
}

export function metaContent(html: string, property: string): string | null {
  const re = new RegExp(
    `<meta[^>]+(?:property|name)=["']${property}["'][^>]+content=["']([^"']+)["']`,
    'i',
  );
  const alt = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${property}["']`,
    'i',
  );
  return html.match(re)?.[1] ?? html.match(alt)?.[1] ?? null;
}

export function extractPriceEur(text: string): number | null {
  const patterns = [
    /(\d[\d\s]{2,})\s*€/,
    /hind[:\s]+(\d[\d\s]{2,})/i,
    /"price"\s*:\s*(\d+)/i,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (!match) continue;
    const value = Number(match[1].replace(/\s/g, ''));
    if (value >= 10_000 && value <= 5_000_000) return value;
  }
  return null;
}

export function extractAreaSqm(text: string): number | null {
  const match = text.match(/(\d+[.,]?\d*)\s*m²/i) ?? text.match(/(\d+[.,]?\d*)\s*m2/i);
  if (!match) return null;
  const value = Number(match[1].replace(',', '.'));
  return value > 5 && value < 500 ? value : null;
}

export function extractRooms(text: string): number | null {
  const match =
    text.match(/(\d+)\s*-\s*toaline/i) ??
    text.match(/(\d+)\s*tuba/i) ??
    text.match(/(\d+)\s*toaline/i);
  if (!match) return null;
  const rooms = Number(match[1]);
  return rooms >= 1 && rooms <= 10 ? rooms : null;
}

export function extractFloor(text: string): number | null {
  const match =
    text.match(/(\d+)\s*\.\s*korrus/i) ??
    text.match(/korrus[:\s]+(\d+)/i);
  if (!match) return null;
  return Number(match[1]);
}

export function extractYearBuilt(text: string): number | null {
  const match =
    text.match(/ehitusaasta[:\s]+(\d{4})/i) ??
    text.match(/aasta[:\s]+(\d{4})/i);
  if (!match) return null;
  const year = Number(match[1]);
  return year >= 1800 && year <= 2100 ? year : null;
}
