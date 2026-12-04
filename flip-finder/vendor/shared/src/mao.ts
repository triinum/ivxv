import { acquisitionCosts } from "./acquisition-costs";
import { LOAN_LTV, loanPrincipal } from "./calc";
import { capitalRenoPerM2ForRegion } from "./prezzari-regionali";

/** @deprecated Prefer residual MAO; kept for older UI copy. */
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

export type MaoCostSplit = {
  /** Notar + riigilõivud + maakler + muud sulgemiskulud (ilma laenuta). */
  transactionCosts: number;
  /** Hüpoteegi/panga sulgemiskulud (finantseerimine). */
  financingCosts: number;
  taxesTotal: number;
  notaryTotal: number;
  agencyTotal: number;
  otherTotal: number;
  mortgageClosingTotal: number;
};

/** Split Italian closing costs into tehing vs finantseerimine at a given price. */
export function maoCostSplitAtPrice(input: {
  purchasePrice: number;
  ltv?: number;
  includeAgency?: boolean;
  includeForeignExtras?: boolean;
}): MaoCostSplit {
  const purchasePrice = Math.max(0, input.purchasePrice || 0);
  const ltv = input.ltv ?? LOAN_LTV;
  const loanAmount = loanPrincipal(purchasePrice, ltv);
  const acq = acquisitionCosts({
    purchasePrice,
    profile: "seconda-casa",
    includeAgency: input.includeAgency !== false,
    loanAmount,
    includeForeignExtras: input.includeForeignExtras !== false,
  });
  return {
    transactionCosts:
      acq.taxesTotal + acq.notaryTotal + acq.agencyTotal + acq.otherTotal,
    financingCosts: acq.mortgageClosingTotal,
    taxesTotal: acq.taxesTotal,
    notaryTotal: acq.notaryTotal,
    agencyTotal: acq.agencyTotal,
    otherTotal: acq.otherTotal,
    mortgageClosingTotal: acq.mortgageClosingTotal,
  };
}

/**
 * Maksimaalne ostuhind (MAO):
 * ARV − remondikulu − tehingukulud − finantseerimiskulu − soovitud netokasum
 *
 * Tehingu- ja finantseerimiskulud sõltuvad ostuhinnast, seega lahendatakse
 * iteratiivselt (või kasutatakse käsitsi üle kirjutatud summasid).
 */
export function maximumAllowableOffer(input: {
  arv: number;
  renovationCost: number;
  desiredProfit: number;
  /** Seed price for cost iteration (asking / prior offer). */
  costBasePrice?: number;
  ltv?: number;
  includeAgency?: boolean;
  /** Manual override — notar, riigilõiv, maakler (+ muu sulgemine). */
  transactionCosts?: number;
  /** Manual override — panga/hüpoteegi kulud. */
  financingCosts?: number;
}): {
  mao: number;
  arv: number;
  renovationCost: number;
  transactionCosts: number;
  financingCosts: number;
  desiredProfit: number;
  taxesTotal: number;
  notaryTotal: number;
  agencyTotal: number;
  otherTotal: number;
  mortgageClosingTotal: number;
} {
  const arv = Number.isFinite(input.arv) ? Math.max(0, input.arv) : 0;
  const reno = Math.max(0, input.renovationCost || 0);
  const profit = Math.max(0, input.desiredProfit || 0);
  const ltv = input.ltv ?? LOAN_LTV;
  const includeAgency = input.includeAgency !== false;

  let price = Math.max(
    0,
    input.costBasePrice != null && Number.isFinite(input.costBasePrice)
      ? Math.max(0, input.costBasePrice)
      : arv - reno - profit,
  );

  let split = maoCostSplitAtPrice({
    purchasePrice: price,
    ltv,
    includeAgency,
  });
  let transaction =
    input.transactionCosts != null
      ? Math.max(0, input.transactionCosts)
      : split.transactionCosts;
  let financing =
    input.financingCosts != null
      ? Math.max(0, input.financingCosts)
      : split.financingCosts;
  let mao = Math.round(arv - reno - transaction - financing - profit);

  const hasOverride =
    input.transactionCosts != null || input.financingCosts != null;

  if (!hasOverride) {
    for (let i = 0; i < 8; i++) {
      price = Math.max(0, mao);
      split = maoCostSplitAtPrice({
        purchasePrice: price > 0 ? price : arv * 0.7,
        ltv,
        includeAgency,
      });
      transaction = split.transactionCosts;
      financing = split.financingCosts;
      const next = Math.round(arv - reno - transaction - financing - profit);
      if (Math.abs(next - mao) <= 1) {
        mao = next;
        break;
      }
      mao = next;
    }
  }

  return {
    mao,
    arv: Math.round(arv),
    renovationCost: Math.round(reno),
    transactionCosts: Math.round(transaction),
    financingCosts: Math.round(financing),
    desiredProfit: Math.round(profit),
    taxesTotal: split.taxesTotal,
    notaryTotal: split.notaryTotal,
    agencyTotal: split.agencyTotal,
    otherTotal: split.otherTotal,
    mortgageClosingTotal: split.mortgageClosingTotal,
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
