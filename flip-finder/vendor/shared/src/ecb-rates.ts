/**
 * ECB SDMX MIR (MFI interest rate) series for Italian residential mortgages.
 * API: https://data-api.ecb.europa.eu/service/data/{flowRef}/{key}?format=jsondata
 */

export const ECB_DATA_API = "https://data-api.ecb.europa.eu/service/data";
export const ECB_MIR_FLOW = "MIR";

/** Italy households — new business lending for house purchase. */
export const ECB_IT_HOUSE_PURCHASE_KEY =
  "M.IT.B.A2C.A+F+I+O+P.R.A.2250.EUR.N";

/** Euro area (changing composition) — same instrument for comparison. */
export const ECB_EA_HOUSE_PURCHASE_KEY =
  "M.U2.B.A2C.A+F+I+O+P.R.A.2250.EUR.N";

export type EcbRateBucketId = "A" | "F" | "I" | "O" | "P";

export type EcbRateBucket = {
  id: EcbRateBucketId;
  /** Short Estonian label for the UI. */
  label: string;
  /** What a borrower typically hears. */
  productHint: string;
  /** ECB maturity dimension name (EN). */
  ecbName: string;
};

export const ECB_RATE_BUCKETS: EcbRateBucket[] = [
  {
    id: "A",
    label: "Keskmine (kõik)",
    productHint: "Uute eluasemelaenude kaalutud keskmine",
    ecbName: "Total",
  },
  {
    id: "F",
    label: "Muutuv / ≤ 1 a",
    productHint: "Variabile / lühike fikseerimine — Intesa, UniCredit jt",
    ecbName: "Up to 1 year",
  },
  {
    id: "I",
    label: "Fiks 1–5 a",
    productHint: "Keskmine fikseeritud periood",
    ecbName: "Over 1 and up to 5 years",
  },
  {
    id: "O",
    label: "Fiks 5–10 a",
    productHint: "Tavaline Itaalia fiksmutuo",
    ecbName: "Over 5 and up to 10 years",
  },
  {
    id: "P",
    label: "Fiks > 10 a",
    productHint: "Pikk fiks — BPER, BPM, Credem jt",
    ecbName: "Over 10 years",
  },
];

export type EcbRatePoint = {
  period: string;
  ratePct: number;
};

export type EcbRateSeries = {
  bucketId: EcbRateBucketId;
  label: string;
  productHint: string;
  latest: EcbRatePoint | null;
  history: EcbRatePoint[];
};

export type EcbMortgageRates = {
  area: "IT" | "U2";
  areaLabel: string;
  flowRef: string;
  key: string;
  sourceUrl: string;
  fetchedAt: string;
  series: EcbRateSeries[];
};

export function ecbSeriesUrl(flowRef: string, key: string, lastN = 6): string {
  const q = new URLSearchParams({
    format: "jsondata",
    lastNObservations: String(lastN),
  });
  return `${ECB_DATA_API}/${flowRef}/${key}?${q.toString()}`;
}

export function bucketMeta(id: string): EcbRateBucket | undefined {
  return ECB_RATE_BUCKETS.find((b) => b.id === id);
}

/**
 * Parse ECB SDMX-JSON (jsondata) MIR response into bucket series.
 * Expects series dimensions to include MATURITY_NOT_IRATE.
 */
export function parseEcbMirJson(
  payload: unknown,
  area: "IT" | "U2",
): Omit<EcbMortgageRates, "fetchedAt" | "sourceUrl" | "key"> & {
  key?: string;
} {
  const data = payload as {
    dataSets?: Array<{
      series?: Record<
        string,
        { observations?: Record<string, Array<number | null>> }
      >;
    }>;
    structure?: {
      dimensions?: {
        series?: Array<{
          id: string;
          values: Array<{ id: string; name?: string }>;
        }>;
        observation?: Array<{
          id: string;
          values: Array<{ id: string }>;
        }>;
      };
    };
  };

  const seriesDims = data.structure?.dimensions?.series ?? [];
  const obsDims = data.structure?.dimensions?.observation ?? [];
  const periods = (obsDims.find((d) => d.id === "TIME_PERIOD")?.values ?? []).map(
    (v) => v.id,
  );
  const maturityIdx = seriesDims.findIndex((d) => d.id === "MATURITY_NOT_IRATE");
  const maturityValues =
    maturityIdx >= 0 ? seriesDims[maturityIdx]!.values : [];

  const rawSeries = data.dataSets?.[0]?.series ?? {};
  const byBucket = new Map<EcbRateBucketId, EcbRatePoint[]>();

  for (const [sk, sv] of Object.entries(rawSeries)) {
    const parts = sk.split(":").map((p) => Number(p));
    const mIndex = maturityIdx >= 0 ? parts[maturityIdx] : 0;
    const maturityId = maturityValues[mIndex ?? 0]?.id as EcbRateBucketId | undefined;
    if (!maturityId || !ECB_RATE_BUCKETS.some((b) => b.id === maturityId)) {
      continue;
    }
    const points: EcbRatePoint[] = [];
    for (const [oi, vals] of Object.entries(sv.observations ?? {})) {
      const period = periods[Number(oi)];
      const rate = vals?.[0];
      if (!period || rate == null || !Number.isFinite(rate)) continue;
      points.push({ period, ratePct: rate });
    }
    points.sort((a, b) => a.period.localeCompare(b.period));
    byBucket.set(maturityId, points);
  }

  const series: EcbRateSeries[] = ECB_RATE_BUCKETS.map((b) => {
    const history = byBucket.get(b.id) ?? [];
    return {
      bucketId: b.id,
      label: b.label,
      productHint: b.productHint,
      latest: history.length ? history[history.length - 1]! : null,
      history,
    };
  });

  return {
    area,
    areaLabel: area === "IT" ? "Itaalia" : "Euroala",
    flowRef: ECB_MIR_FLOW,
    series,
  };
}
