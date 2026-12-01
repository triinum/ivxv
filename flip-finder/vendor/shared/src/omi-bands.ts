import { regionOfListing } from "./regions";
import type { Listing } from "./types";
import openData from "./data/omi-open-data.json";

/**
 * OMI €/m² bands: prefer bundled Agenzia Entrate open data (via ondata /
 * dedoitalia), fall back to coarse regional estimates. Live parcel quotes
 * come from Zornade when ZORNADE_API_KEY is set (web API).
 */

export type OmiBandSource = "omi-open-data" | "estimate" | "zornade";

export type OmiBand = {
  region: string;
  /** Comune when matched from open data / live API. */
  city?: string;
  saleMin: number;
  saleMax: number;
  rentMin: number;
  rentMax: number;
  source: OmiBandSource;
  note: string;
  /** Sample size when from aggregated open data. */
  n?: number;
};

export type OmiComparison = {
  band: OmiBand;
  listingPerM2: number;
  saleMid: number;
  vsSale: "below" | "in-band" | "above";
  discountToMidPct: number;
  rentAssumed: number;
  rentVsBand: "below" | "in-band" | "above" | "unknown";
};

type OpenBand = {
  saleMin: number;
  saleMax: number;
  rentMin: number;
  rentMax: number;
  n: number;
};

type OpenDataFile = {
  source: string;
  via: string;
  attribution: string;
  officialUrl: string;
  ondataUrl: string;
  datasetUrl: string;
  note: string;
  regions: Record<string, OpenBand>;
  cities: Record<string, OpenBand>;
};

const OMI_OPEN = openData as OpenDataFile;

/** Coarse fallback if open-data miss (should be rare). */
const REGION_ESTIMATE: Record<
  string,
  { saleMin: number; saleMax: number; rentMin: number; rentMax: number }
> = {
  Abruzzo: { saleMin: 600, saleMax: 1600, rentMin: 4, rentMax: 9 },
  Molise: { saleMin: 500, saleMax: 1400, rentMin: 3.5, rentMax: 8 },
  Calabria: { saleMin: 500, saleMax: 1500, rentMin: 3.5, rentMax: 8 },
  Sicilia: { saleMin: 700, saleMax: 2200, rentMin: 4.5, rentMax: 10 },
  Sardegna: { saleMin: 900, saleMax: 2800, rentMin: 5, rentMax: 12 },
  Puglia: { saleMin: 800, saleMax: 2400, rentMin: 5, rentMax: 11 },
  Basilicata: { saleMin: 550, saleMax: 1500, rentMin: 3.5, rentMax: 8 },
  Campania: { saleMin: 1200, saleMax: 3500, rentMin: 7, rentMax: 14 },
  Lazio: { saleMin: 1800, saleMax: 5500, rentMin: 10, rentMax: 20 },
  Toscana: { saleMin: 1600, saleMax: 4500, rentMin: 9, rentMax: 16 },
  Umbria: { saleMin: 900, saleMax: 2200, rentMin: 5, rentMax: 10 },
  Marche: { saleMin: 1000, saleMax: 2500, rentMin: 5.5, rentMax: 11 },
  "Emilia-Romagna": { saleMin: 1600, saleMax: 4000, rentMin: 9, rentMax: 15 },
  Liguria: { saleMin: 1800, saleMax: 5000, rentMin: 9, rentMax: 17 },
  Lombardia: { saleMin: 2000, saleMax: 6500, rentMin: 11, rentMax: 22 },
  Piemonte: { saleMin: 1200, saleMax: 3200, rentMin: 7, rentMax: 13 },
  Veneto: { saleMin: 1400, saleMax: 3800, rentMin: 8, rentMax: 14 },
  "Friuli-Venezia Giulia": { saleMin: 1100, saleMax: 2800, rentMin: 6, rentMax: 12 },
  "Trentino-Alto Adige": { saleMin: 1800, saleMax: 5000, rentMin: 9, rentMax: 16 },
  "Valle d'Aosta": { saleMin: 1600, saleMax: 4500, rentMin: 8, rentMax: 15 },
};

const ITALY_FALLBACK = {
  saleMin: 900,
  saleMax: 3200,
  rentMin: 5,
  rentMax: 14,
};

export const OMI_DATA_META = {
  attribution: OMI_OPEN.attribution,
  officialUrl: OMI_OPEN.officialUrl,
  ondataUrl: OMI_OPEN.ondataUrl,
  datasetUrl: OMI_OPEN.datasetUrl,
  note: OMI_OPEN.note,
  zornadeDocsUrl: "https://app.zornade.com/api/quotazioni-omi/",
};

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Longest-first so "L'Aquila" wins over shorter tokens. */
const CITY_NAMES = Object.keys(OMI_OPEN.cities).sort(
  (a, b) => b.length - a.length,
);

function isStreetSegment(seg: string): boolean {
  return /^(via|viale|corso|piazza|piazzale|largo|vicolo|strada|contrada|lungotevere)\b/i.test(
    seg.trim(),
  );
}

function cityInText(hayRaw: string): string | undefined {
  const hay = hayRaw.toLowerCase();
  for (const name of CITY_NAMES) {
    const re = new RegExp(
      `(?:^|[^a-zà-ÿ])${escapeRe(name.toLowerCase())}(?:$|[^a-zà-ÿ])`,
      "i",
    );
    if (re.test(hay)) return name;
  }
  return undefined;
}

/**
 * Match OMI city from address / city fields.
 * Prefer comma segments that are not street lines (avoids "Via Roma" → Roma).
 */
export function matchOmiCity(text: string): string | undefined {
  const segments = text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const placeSegments = segments.filter((s) => !isStreetSegment(s));
  // City is usually near the end of an Italian address.
  for (const seg of [...placeSegments].reverse()) {
    const hit = cityInText(seg);
    if (hit) return hit;
  }
  // Whole non-street blob (e.g. city field "Sulmona")
  if (!text.includes(",")) {
    return cityInText(text);
  }
  return undefined;
}

function openNote(scope: string, n?: number): string {
  const samples = n != null ? ` · ${n} Abitazioni civili tsooni` : "";
  return `${OMI_OPEN.note} Vahemik: ${scope}${samples}. ${OMI_OPEN.attribution}.`;
}

export function omiBandForListing(listing: Listing): OmiBand {
  const region =
    listing.region ||
    regionOfListing(listing.address, listing.city) ||
    "Italia";
  const hay = `${listing.address} ${listing.city} ${region}`;
  const city = matchOmiCity(hay);

  if (city && OMI_OPEN.cities[city]) {
    const raw = OMI_OPEN.cities[city];
    return {
      region,
      city,
      saleMin: raw.saleMin,
      saleMax: raw.saleMax,
      rentMin: raw.rentMin,
      rentMax: raw.rentMax,
      n: raw.n,
      source: "omi-open-data",
      note: openNote(city, raw.n),
    };
  }

  const openRegion = OMI_OPEN.regions[region];
  if (openRegion) {
    return {
      region,
      saleMin: openRegion.saleMin,
      saleMax: openRegion.saleMax,
      rentMin: openRegion.rentMin,
      rentMax: openRegion.rentMax,
      n: openRegion.n,
      source: "omi-open-data",
      note: openNote(region, openRegion.n),
    };
  }

  const est = REGION_ESTIMATE[region] ?? ITALY_FALLBACK;
  return {
    region,
    ...est,
    source: "estimate",
    note: "Hinnanguline residenziale vahemik (fallback). Eelistatud allikas: Agenzia Entrate – OMI open data.",
  };
}

function position(
  value: number,
  min: number,
  max: number,
): "below" | "in-band" | "above" {
  if (value < min) return "below";
  if (value > max) return "above";
  return "in-band";
}

export function compareListingToOmi(
  listing: Listing,
  rentPerM2: number,
  bandOverride?: OmiBand,
): OmiComparison {
  const band = bandOverride ?? omiBandForListing(listing);
  const listingPerM2 =
    listing.area > 0 ? listing.price / listing.area : listing.price;
  const saleMid = (band.saleMin + band.saleMax) / 2;
  const discountToMidPct =
    saleMid > 0 ? (saleMid - listingPerM2) / saleMid : 0;
  const rentAssumed = rentPerM2 > 0 ? rentPerM2 : 0;

  return {
    band,
    listingPerM2,
    saleMid,
    vsSale: position(listingPerM2, band.saleMin, band.saleMax),
    discountToMidPct,
    rentAssumed,
    rentVsBand:
      rentAssumed > 0
        ? position(rentAssumed, band.rentMin, band.rentMax)
        : "unknown",
  };
}

export type ArvEstimate = {
  arv: number;
  perM2: number;
  /** As-is market mid vs post-reno lean toward band max. */
  mode: "as-is" | "after-reno";
  basis: string;
};

function roundMoney(n: number): number {
  if (n >= 100_000) return Math.round(n / 1000) * 1000;
  if (n >= 10_000) return Math.round(n / 500) * 500;
  return Math.round(n / 100) * 100;
}

/**
 * Estimate After Repair Value from OMI-style sale bands × area.
 * After reno → lean toward zone max (buono); otherwise zone midpoint.
 */
export function estimateArv(
  listing: Listing,
  opts?: { afterReno?: boolean; band?: OmiBand },
): ArvEstimate {
  const band = opts?.band ?? omiBandForListing(listing);
  const saleMid = (band.saleMin + band.saleMax) / 2;
  const afterReno =
    opts?.afterReno ?? Boolean(listing.needsRenovation);

  // Post-reno: 35% mid + 65% max. As-is: midpoint.
  const perM2 = afterReno
    ? saleMid * 0.35 + band.saleMax * 0.65
    : saleMid;

  const raw = listing.area > 0 ? perM2 * listing.area : perM2;
  // Floor: at least asking (conservative ARV shouldn't invent a crash below list)
  const floored = Math.max(raw, listing.price);
  const arv = roundMoney(floored);

  const place = band.city ?? band.region;
  return {
    arv,
    perM2: listing.area > 0 ? arv / listing.area : perM2,
    mode: afterReno ? "after-reno" : "as-is",
    basis: afterReno
      ? `${place}: pärast remonti ~${Math.round(perM2)} €/m² (OMI kesk–max) × ${listing.area} m²`
      : `${place}: turu keskpunkt ~${Math.round(perM2)} €/m² × ${listing.area} m²`,
  };
}

/** Build an OmiBand from a live Zornade valuation row. */
export function bandFromZornadeValuation(input: {
  region: string;
  city?: string;
  saleMin: number;
  saleMax: number;
  rentMin: number;
  rentMax: number;
  zone?: string;
}): OmiBand {
  const place = input.city
    ? `${input.city}${input.zone ? ` · ${input.zone}` : ""}`
    : input.region;
  return {
    region: input.region,
    city: input.city,
    saleMin: input.saleMin,
    saleMax: input.saleMax,
    rentMin: input.rentMin,
    rentMax: input.rentMax,
    source: "zornade",
    note: `Live OMI tsoon (${place}) Zornade API kaudu. ${OMI_OPEN.attribution}.`,
  };
}
