import {
  ZORNADE_API_BASE,
  pickResidentialValuation,
  valuationToBandNumbers,
  type ZornadeParcelLookup,
  type ZornadeValuationRow,
} from "@flip-finder/shared";

function apiKey(): string | undefined {
  const key = process.env.ZORNADE_API_KEY?.trim();
  return key || undefined;
}

export function zornadeConfigured(): boolean {
  return Boolean(apiKey());
}

async function zornadeGet<T>(
  path: string,
  query: Record<string, string | number | undefined>,
): Promise<T | null> {
  const key = apiKey();
  if (!key) return null;

  const url = new URL(`${ZORNADE_API_BASE}${path}`);
  for (const [k, v] of Object.entries(query)) {
    if (v == null || v === "") continue;
    url.searchParams.set(k, String(v));
  }

  const res = await fetch(url, {
    headers: { "x-api-key": key, Accept: "application/json" },
    next: { revalidate: 0 },
  });
  if (!res.ok) return null;
  return (await res.json()) as T;
}

type GeocodeHit = {
  lat?: number;
  lng?: number;
  latitude?: number;
  longitude?: number;
  city?: string;
  municipality?: string;
};

type GeocodeResponse = {
  data?: GeocodeHit[] | GeocodeHit;
  results?: GeocodeHit[];
};

type LocateResponse = {
  data?: Array<{ fid?: number; id?: number }>;
  results?: Array<{ fid?: number; id?: number }>;
};

type ParcelResponse = {
  fid?: number;
  municipality?: {
    name?: string;
    province?: string;
    region?: string;
  };
  valuation?: ZornadeValuationRow[];
  data?: {
    fid?: number;
    municipality?: ParcelResponse["municipality"];
    valuation?: ZornadeValuationRow[];
  };
};

function firstGeocode(payload: GeocodeResponse | null): GeocodeHit | null {
  if (!payload) return null;
  if (Array.isArray(payload.data) && payload.data[0]) return payload.data[0];
  if (payload.data && !Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(payload.results) && payload.results[0]) return payload.results[0];
  return null;
}

function firstParcelId(payload: LocateResponse | null): number | null {
  if (!payload) return null;
  const rows = payload.data ?? payload.results ?? [];
  const row = rows[0];
  if (!row) return null;
  const id = row.fid ?? row.id;
  return typeof id === "number" ? id : null;
}

/**
 * Address → geocode → parcel locate → OMI valuation (Abitazioni civili).
 * Returns null when API key missing or lookup fails.
 */
export async function lookupOmiByAddress(
  address: string,
  cityHint?: string,
): Promise<
  | (ZornadeParcelLookup & {
      saleMin: number;
      saleMax: number;
      rentMin: number;
      rentMax: number;
      zone?: string;
      propertyType?: string;
      condition?: string;
    })
  | null
> {
  const q = address.trim();
  if (q.length < 2) return null;

  const geo = await zornadeGet<GeocodeResponse>("/geocode/search", {
    q,
    city: cityHint,
    limit: 5,
  });
  const hit = firstGeocode(geo);
  const lat = hit?.lat ?? hit?.latitude;
  const lng = hit?.lng ?? hit?.longitude;
  if (lat == null || lng == null) return null;

  const located = await zornadeGet<LocateResponse>("/parcels/locate", {
    lat,
    lng,
    limit: 5,
  });
  const parcelId = firstParcelId(located);
  if (parcelId == null) return null;

  const parcel = await zornadeGet<ParcelResponse>(`/parcels/${parcelId}`, {
    include: "basic,valuation",
  });
  if (!parcel) return null;

  const body = parcel.data ?? parcel;
  const rows = body.valuation ?? [];
  const picked = pickResidentialValuation(rows);
  if (!picked) return null;
  const nums = valuationToBandNumbers(picked);
  if (!nums) return null;

  return {
    parcelId,
    region: body.municipality?.region,
    city: body.municipality?.name ?? hit?.city ?? hit?.municipality,
    province: body.municipality?.province,
    lat,
    lng,
    valuation: rows,
    ...nums,
    zone: picked.zone ?? picked.zone_description,
    propertyType: picked.property_type,
    condition: picked.condition,
  };
}
