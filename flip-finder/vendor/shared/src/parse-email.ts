import { matchRegion } from "./regions";
import type { Listing } from "./types";

/** Cap body size so regex work stays bounded. */
export const MAX_EMAIL_BODY_CHARS = 20_000;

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

/** Money: thousand-grouped or plain digits (1–12), no free [\d\s]+ runs. */
const MONEY =
  String.raw`(\d{1,3}(?:[.\s]\d{3})+(?:[.,]\d{1,2})?|\d{1,12}(?:[.,]\d{1,2})?)`;

/** Area figure: digits with optional decimal. */
const AREA_NUM = String.raw`(\d{1,6}(?:[.,]\d{1,2})?)`;

export function emailBodyToText(raw: string): string {
  const trimmed = raw.trim().slice(0, MAX_EMAIL_BODY_CHARS);
  if (/<[a-z][\s\S]*>/i.test(trimmed)) return stripHtml(trimmed);
  return trimmed;
}

export type ParsedListingFields = {
  price?: number;
  address?: string;
  area?: number;
  rooms?: number;
  listingUrl?: string;
};

export function extractListingFields(text: string): ParsedListingFields {
  const body = emailBodyToText(text);

  const price = toNumber(
    find(body, [
      new RegExp(
        String.raw`(?:hind|prezzo|price|prezzo di vendita)[:\s]+${MONEY}\s{0,5}(?:€|eur)`,
        "i",
      ),
      // Idealista card: "500 €/month" or "289 000 €"
      new RegExp(
        String.raw`${MONEY}\s{0,5}(?:€|eur)(?:\s*/\s*(?:month|mese|kuu))?`,
        "i",
      ),
      new RegExp(String.raw`€\s{0,5}${MONEY}`, "i"),
    ]),
  );

  let address = find(body, [
    /(?:aadress|indirizzo|address|via\/piazza)[:\s]+([^\n]{2,120})/i,
    /(?:objekt|immobile|oggetto)[:\s]+([^\n]{2,120})/i,
    // "in Via Fontanella, 26, Avegno" (Idealista EN headline)
    /(?:in\s+)?((?:Via|Viale|Piazza|Corso|Vicolo)\s+[^,\n]{2,60},\s*\d{1,5},\s*[A-Za-zÀ-ÿ'][A-Za-zÀ-ÿ' -]{1,38})/i,
    // "Via Tortona 12, Milano"
    /((?:Via|Viale|Piazza|Corso|Vicolo)\s+[^\n,]{2,80},\s*[A-Za-zÀ-ÿ' -]{2,40})/i,
    // "Via Fontanella, 26" (+ city on same/next line)
    /((?:Via|Viale|Piazza|Corso|Vicolo)\s+[^,\n]{2,60},\s*\d{1,5})/i,
  ]);

  if (address) {
    address = address
      .replace(/\b(View map|Mappa|Guarda la mappa)\b.*$/i, "")
      .trim();
  }

  if (address && /,\s*\d{1,5}$/.test(address)) {
    const lines = body.split(/\n/).map((l) => l.trim());
    const streetLine = lines.findIndex((l) => l.includes(address!));
    if (streetLine >= 0) {
      const next = lines[streetLine + 1]
        ?.replace(/\b(View map|Mappa|Guarda la mappa)\b.*$/i, "")
        .trim();
      if (next && /^[A-Za-zÀ-ÿ'][A-Za-zÀ-ÿ' -]{1,38}$/.test(next)) {
        address = `${address}, ${next}`;
      }
    }
    // Same line: "Via Fontanella, 26 Avegno View map"
    const same = body.match(
      new RegExp(
        String.raw`${address.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\s+([A-Za-zÀ-ÿ'][A-Za-zÀ-ÿ' -]{1,38})(?:\s+View map)?`,
        "i",
      ),
    );
    if (same?.[1] && !address.includes(same[1])) {
      address = `${address}, ${same[1].trim()}`;
    }
  }

  const area = toNumber(
    find(body, [
      new RegExp(
        String.raw`(?:pind(?:ala)?|superficie|surface|mq)[:\s]+${AREA_NUM}\s{0,5}(?:m²|m2|m|mq)?`,
        "i",
      ),
      // No \b after m² — ² is non-word, so \b fails before newline.
      new RegExp(String.raw`${AREA_NUM}\s{0,5}(?:m²|m2|mq)(?!\w)`, "i"),
    ]),
  );

  const rooms = toNumber(
    find(body, [
      // Prefer "2 rooms" / "3 locali" before label:value (avoids "rooms\n1st floor")
      /(\d{1,2})\s+(?:tuba|tubades?|locali|stanze|camere|vani|rooms)\b/i,
      /(?:toad|locali|stanze|rooms|camere)[:\s]+(\d{1,2})\b/i,
    ]),
  );

  const listingUrl = find(body, [
    /(https?:\/\/(?:www\.)?idealista\.it\/[^\s"'<>]{1,200})/i,
    /(https?:\/\/(?:www\.)?immobiliare\.it\/[^\s"'<>]{1,200})/i,
  ]);

  return { price, address, area, rooms, listingUrl };
}

export function missingListingFields(fields: ParsedListingFields): string[] {
  const missing: string[] = [];
  if (fields.price == null) missing.push("hind");
  if (!fields.address) missing.push("aadress");
  if (fields.area == null) missing.push("pind");
  if (fields.rooms == null) missing.push("tubade arv");
  if (!fields.listingUrl) missing.push("Idealista/Immobiliare link");
  return missing;
}

export function parseEmailListing(
  text: string,
  id: string,
  source: Listing["source"] = "paste",
): Listing | null {
  const body = emailBodyToText(text);
  const fields = extractListingFields(text);
  const { price, address, area, rooms, listingUrl } = fields;
  if (
    price == null ||
    !address ||
    area == null ||
    rooms == null ||
    !listingUrl
  ) {
    return null;
  }

  const city =
    address
      .split(",")
      .map((p) => p.trim())
      .at(-1) ?? "";

  const needsRenovation =
    /\b(da\s+ristrutturare|ristrutturare|renoveeri|renovation|da\s+rifare|da\s+sistemare|da\s+completare)\b/i.test(
      body,
    ) || undefined;

  const heating =
    body.match(
      /\b((?:individual\s+heating|riscaldamento)[^\n]{0,40}|GPL|propane\/butane\s+gas|propane|butane|metano|pompa\s+di\s+calore)\b/i,
    )?.[0]
      ?.trim()
      .slice(0, 80) || undefined;

  const energyLabel =
    body.match(
      /\b(?:APE|classe\s+energetica|energy\s+(?:class|efficiency(?:\s+rating)?))[^\nA-G]{0,30}\b([A-G])\b/i,
    )?.[1] ||
    (/\b(ECI\s+not\s+indicated|APE\s+non\s+indicat|non\s+indicat[ao])\b/i.test(
      body,
    )
      ? "unknown"
      : undefined);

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
    description: body.slice(0, 3500),
    heating,
    energyLabel,
  };
}
