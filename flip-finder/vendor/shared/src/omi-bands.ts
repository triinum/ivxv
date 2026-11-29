import { regionOfListing } from "./regions";
import type { Listing } from "./types";

/**
 * Approximate residential OMI-style €/m² bands by region (sale + monthly rent).
 * These are Flip Finder working estimates for go/no-go — not a substitute for
 * official Agenzia delle Entrate OMI quotations. Cite OMI when using live data.
 *
 * Optional live API later: OpenAPI.it /IT-omi with OMI_API_KEY.
 */
export type OmiBand = {
  region: string;
  saleMin: number;
  saleMax: number;
  rentMin: number;
  rentMax: number;
  source: "estimate";
  note: string;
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

/** Rough residenziale bands (€/m² sale; €/m²/month rent). */
const REGION_BANDS: Record<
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

export function omiBandForListing(listing: Listing): OmiBand {
  const region =
    listing.region ||
    regionOfListing(listing.address, listing.city) ||
    "Italia";
  const raw = REGION_BANDS[region] ?? ITALY_FALLBACK;
  return {
    region,
    ...raw,
    source: "estimate",
    note:
      "Hinnanguline residenziale vahemik piirkonna järgi (OMI-stiilis). Ametlikud tsoonivahemikud: Agenzia delle Entrate – OMI.",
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
): OmiComparison {
  const band = omiBandForListing(listing);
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
 * Estimate After Repair Value from regional OMI-style sale bands × area.
 * After reno → lean toward zone max (buono); otherwise zone midpoint.
 */
export function estimateArv(
  listing: Listing,
  opts?: { afterReno?: boolean },
): ArvEstimate {
  const band = omiBandForListing(listing);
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

  return {
    arv,
    perM2: listing.area > 0 ? arv / listing.area : perM2,
    mode: afterReno ? "after-reno" : "as-is",
    basis: afterReno
      ? `${band.region}: pärast remonti ~${Math.round(perM2)} €/m² (OMI kesk–max) × ${listing.area} m²`
      : `${band.region}: turu keskpunkt ~${Math.round(perM2)} €/m² × ${listing.area} m²`,
  };
}
