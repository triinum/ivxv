/**
 * Zornade OMI / catasto API helpers (pure parsing).
 * Live HTTP lives in the web service — needs ZORNADE_API_KEY.
 * Docs: https://app.zornade.com/api/quotazioni-omi/
 */

export const ZORNADE_API_BASE = "https://api.zornade.com/api/v2";

export type ZornadePurchaseRent = {
  min_eur_m2?: number;
  max_eur_m2?: number;
};

export type ZornadeValuationRow = {
  zone?: string;
  zone_description?: string;
  fascia?: string;
  municipality?: string;
  property_type?: string;
  condition?: string;
  purchase?: ZornadePurchaseRent;
  rental?: ZornadePurchaseRent;
};

export type ZornadeParcelLookup = {
  parcelId: number;
  region?: string;
  city?: string;
  province?: string;
  lat?: number;
  lng?: number;
  valuation: ZornadeValuationRow[];
};

/** Prefer Abitazioni civili / NORMALE when several rows exist. */
export function pickResidentialValuation(
  rows: ZornadeValuationRow[],
): ZornadeValuationRow | undefined {
  if (!rows.length) return undefined;
  const civil = rows.filter((r) =>
    /abitazioni\s+civili/i.test(r.property_type ?? ""),
  );
  const pool = civil.length ? civil : rows;
  const normale = pool.find((r) => /normale/i.test(r.condition ?? ""));
  return normale ?? pool[0];
}

export function valuationToBandNumbers(row: ZornadeValuationRow): {
  saleMin: number;
  saleMax: number;
  rentMin: number;
  rentMax: number;
} | null {
  const saleMin = row.purchase?.min_eur_m2;
  const saleMax = row.purchase?.max_eur_m2;
  if (
    saleMin == null ||
    saleMax == null ||
    !Number.isFinite(saleMin) ||
    !Number.isFinite(saleMax)
  ) {
    return null;
  }
  return {
    saleMin,
    saleMax,
    rentMin: row.rental?.min_eur_m2 ?? 0,
    rentMax: row.rental?.max_eur_m2 ?? 0,
  };
}
