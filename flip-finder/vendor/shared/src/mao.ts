import { capitalRenoPerM2ForRegion } from "./prezzari-regionali";

/** Classic US flip "70% rule" — MAO ceiling vs ARV before reno & profit. */
export const MAO_ARV_RATIO = 0.7;

export type RenoIntensity = "light" | "medium" | "major";

export const RENO_INTENSITY_OPTIONS: {
  id: RenoIntensity;
  label: string;
  /** Share of regional full-reno €/m². */
  ofFullReno: number;
  hint: string;
}[] = [
  {
    id: "light",
    label: "Kerge",
    ofFullReno: 0.28,
    hint: "Värv, põrandad, kosmeetika",
  },
  {
    id: "medium",
    label: "Keskmine",
    ofFullReno: 0.55,
    hint: "Köök/vann + osaline uuendus",
  },
  {
    id: "major",
    label: "Kapitaalremont",
    ofFullReno: 1,
    hint: "Täis ristrutturazione (Prezzari)",
  },
];

export function renoCostForIntensity(input: {
  area: number;
  intensity: RenoIntensity;
  region?: string | null;
}): { perM2: number; total: number; fullPerM2: number } {
  const fullPerM2 = capitalRenoPerM2ForRegion(input.region);
  const opt =
    RENO_INTENSITY_OPTIONS.find((o) => o.id === input.intensity) ??
    RENO_INTENSITY_OPTIONS[2]!;
  const perM2 = Math.round(fullPerM2 * opt.ofFullReno);
  const area = Math.max(0, input.area);
  return {
    perM2,
    total: Math.round(area * perM2),
    fullPerM2,
  };
}

/**
 * Maximum Allowable Offer:
 * MAO = ARV × 0.7 − renovation − desired profit (or wholesale fee).
 */
export function maximumAllowableOffer(input: {
  arv: number;
  renovationCost: number;
  desiredProfit: number;
  arvRatio?: number;
}): {
  mao: number;
  arvCap: number;
  renovationCost: number;
  desiredProfit: number;
  ratio: number;
} {
  const ratio = input.arvRatio ?? MAO_ARV_RATIO;
  const arv = Number.isFinite(input.arv) ? Math.max(0, input.arv) : 0;
  const reno = Math.max(0, input.renovationCost || 0);
  const profit = Math.max(0, input.desiredProfit || 0);
  const arvCap = Math.round(arv * ratio);
  const mao = Math.round(arvCap - reno - profit);
  return {
    mao,
    arvCap,
    renovationCost: Math.round(reno),
    desiredProfit: Math.round(profit),
    ratio,
  };
}

export function maoVsAsking(
  mao: number,
  askingPrice: number,
): {
  delta: number;
  overAsking: boolean;
  /** How much below asking the MAO sits (positive = room to negotiate). */
  headroom: number;
} {
  const delta = Math.round(mao - askingPrice);
  return {
    delta,
    overAsking: mao >= askingPrice,
    headroom: Math.round(askingPrice - mao),
  };
}
