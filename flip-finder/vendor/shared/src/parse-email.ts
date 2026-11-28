import { matchRegion } from "./regions";
import type { Listing } from "./types";

function toNumber(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  let s = raw.trim().replace(/\s/g, "");
  // Italian thousands: 289.000 or 289.000,50
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (/^\d+,\d+$/.test(s)) {
    s = s.replace(",", ".");
  } else {
    s = s.replace(",", ".");
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<\/div>/gi, "\n")
    .replace(/<\/tr>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&euro;/gi, "€")
    .replace(/&#\d+;/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function find(text: string, patterns: RegExp[]): string | undefined {
  for (const pattern of patterns) {
    const m = text.match(pattern);
    if (m?.[1]) return m[1].trim();
  }
  return undefined;
}

export function emailBodyToText(raw: string): string {
  const trimmed = raw.trim();
  if (/<[a-z][\s\S]*>/i.test(trimmed)) return stripHtml(trimmed);
  return trimmed;
}

export function parseEmailListing(
  text: string,
  id: string,
  source: Listing["source"] = "paste",
): Listing | null {
  const body = emailBodyToText(text);

  const price = toNumber(
    find(body, [
      /(?:hind|prezzo|price|prezzo di vendita)[:\s]+([\d.\s]+(?:[.,]\d+)?)\s*(?:€|eur)/i,
      /€\s*([\d.\s]+(?:[.,]\d+)?)/i,
      /([\d.\s]{4,})\s*(?:€|eur)/i,
    ]),
  );

  const address = find(body, [
    /(?:aadress|indirizzo|address|via\/piazza)[:\s]+([^\n]+)/i,
    /(?:objekt|immobile|oggetto)[:\s]+([^\n]+)/i,
    /((?:Via|Viale|Piazza|Corso|Vicolo)\s+[^\n,]{2,80},\s*[A-Za-zÀ-ÿ' -]{2,40})/i,
  ]);

  const area = toNumber(
    find(body, [
      /(?:pind(?:ala)?|superficie|surface|mq)[:\s]+([\d.\s]+(?:[.,]\d+)?)\s*(?:m²|m2|m|mq)?/i,
      /([\d.\s]+(?:[.,]\d+)?)\s*(?:m²|m2|mq)\b/i,
    ]),
  );

  const rooms = toNumber(
    find(body, [
      /(?:toad|locali|stanze|rooms|camere)[:\s]+(\d+)/i,
      /(\d+)\s*(?:tuba|locali|stanze|camere|vani)/i,
    ]),
  );

  const listingUrl = find(body, [
    /(https?:\/\/(?:www\.)?idealista\.it\/[^\s"'<>]+)/i,
    /(https?:\/\/(?:www\.)?immobiliare\.it\/[^\s"'<>]+)/i,
  ]);

  if (!price || !address || !area || !rooms || !listingUrl) return null;

  const city =
    address
      .split(",")
      .map((p) => p.trim())
      .at(-1) ?? "";

  const needsRenovation =
    /\b(da\s+ristrutturare|ristrutturare|renoveeri|renovation|da\s+rifare|da\s+sistemare|da\s+completare)\b/i.test(
      body,
    ) || undefined;

  return {
    id,
    address: address
      .replace(/,?\s*(?:italia|italy|eesti)$/i, "")
      .trim(),
    city,
    region: matchRegion(`${address} ${city} ${body}`) || undefined,
    price,
    rooms,
    area,
    listingUrl: listingUrl.replace(/[),.;]+$/, ""),
    source,
    needsRenovation,
  };
}
