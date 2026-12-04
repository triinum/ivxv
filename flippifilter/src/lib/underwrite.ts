import {
  DEFAULT_FLIP_ASSUMPTIONS,
  runFlipCalc,
  type FlipCalcAssumptions,
  type FlipScenarioResult,
} from "./flipCalc";
import { DEFAULT_BUY_BOX, type BuyBox } from "./roadmap";

export type DealInputs = {
  purchase?: number;
  arv?: number;
  rehab?: number;
  closing?: number;
  holding?: number;
  rentMonthly?: number;
  beds?: number;
  baths?: number;
  sqft?: number;
  rehabDays?: number;
  marketDays?: number;
  desiredProfit?: number;
  monthlyInsurance?: number;
  monthlyUtilities?: number;
  monthlyTaxes?: number;
  hardMoneyRate?: number;
  hardMoneyPoints?: number;
  hardMoneyFees?: number;
  sellingCommission?: number;
  sellingClosingCost?: number;
  trrBuffer?: number;
  staging?: number;
  address?: string;
  sourceUrl?: string;
  hardNoHits: string[];
  rawMentions: Record<string, number | undefined>;
};

export type CheckResult = {
  id: string;
  label: string;
  status: "pass" | "warn" | "fail" | "unknown";
  detail: string;
};

export type UnderwriteResult = {
  inputs: DealInputs;
  assumptions: FlipCalcAssumptions;
  allIn?: number;
  maoRoadmap?: number;
  moaFlip?: number;
  mao?: number;
  allInPctOfArv?: number;
  equityPct?: number;
  rehabPctOfPurchase?: number;
  flipBase?: FlipScenarioResult;
  flipBest?: FlipScenarioResult;
  verdict: "sobib" | "piiriline" | "ei_sobi" | "puudulik";
  verdictLabel: string;
  summary: string;
  checks: CheckResult[];
};

function parseMoney(text: string, patterns: RegExp[]): number | undefined {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (!match) continue;
    const raw = (match[1] || match[2] || "").replace(/[,\s]/g, "");
    const value = Number(raw);
    if (Number.isFinite(value) && value > 0) return value;
  }
  return undefined;
}

function parseCount(text: string, patterns: RegExp[]): number | undefined {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (!match) continue;
    const value = Number(match[1]);
    if (Number.isFinite(value) && value > 0) return value;
  }
  return undefined;
}

/** Always return a fraction (3% → 0.03, 1% → 0.01, 0.03 → 0.03). */
function parsePercent(text: string, patterns: RegExp[]): number | undefined {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (!match) continue;
    const value = Number(match[1]);
    if (!Number.isFinite(value) || value < 0) continue;
    if (value === 0) return 0;
    // "1%" and "7" both mean percent points in these fields
    if (/%/.test(match[0]) || value >= 1) return value / 100;
    return value;
  }
  return undefined;
}

export function extractDealInputs(text: string): DealInputs {
  const normalized = text.replace(/\u00a0/g, " ");

  const purchase = parseMoney(normalized, [
    /(?:asking\s*price|list(?:ing)?\s*price|ostuhind|purchase(?:\s*price)?|price)\s*[:=]?\s*\$?\s*([\d,.]+)/i,
    /\$\s*([\d,]{5,})(?:\s*(?:asking|list|ost))?/i,
  ]);

  const arv = parseMoney(normalized, [
    /(?:after[\s-]?repair\s*value|j\u00e4relv\u00e4\u00e4rtus|zestimate|estimated\s*value)\s*[:=~-]?\s*\$?\s*([\d,.]+)/i,
    /\barv\b[^\n$]{0,40}\$\s*([\d,.]+)/i,
    /(?:sold\s+comps?[^\n$]{0,40})\$\s*([\d,.]+)/i,
  ]);

  const rehab = parseMoney(normalized, [
    /(?:rehab(?:\s*(?:base\s*case|estimate))?|remont(?:i)?(?:\s*hinnang)?|repairs?)\s*[:=~-]?\s*\$?\s*([\d,.]+)/i,
  ]);

  const closing = parseMoney(normalized, [
    /(?:buy[\s-]?side\s*)?closing(?:\s*costs?)?\s*[:=~-]?\s*\$?\s*([\d,.]+)/i,
  ]);

  const beds = parseCount(normalized, [
    /(\d+)\s*(?:bed(?:room)?s?|magamistuba|mag)/i,
    /(\d+)\s*\/\s*\d+\s*(?:bath|vann)/i,
  ]);
  const baths = parseCount(normalized, [
    /(\d+(?:\.\d+)?)\s*(?:bath(?:room)?s?|vannituba|vann)/i,
    /\d+\s*\/\s*(\d+(?:\.\d+)?)\s*(?:bath|vann)/i,
  ]);
  const sqft = parseCount(normalized, [
    /(?:sqft|sq\.?\s*ft\.?|pindala)\s*[:=]?\s*([\d,.]+)/i,
    /([\d,.]+)\s*(?:sqft|sq\.?\s*ft)/i,
  ]);

  const rehabDays = parseCount(normalized, [
    /(?:time\s*until\s*rehab|rehab(?:\s*complete)?)\s*[:=]?\s*(\d+)\s*(?:days|p)/i,
    /(\d+)\s*(?:days|p\u00e4eva)[^\n]{0,20}(?:rehab|remont)/i,
  ]);
  const marketDays = parseCount(normalized, [
    /(?:time\s*on\s*market|listing\s*\+\s*contract|turuaeg)[^\d]{0,40}(\d+)/i,
  ]);

  const desiredProfit = parseMoney(normalized, [
    /(?:desired\s*profit|soovitud\s*kasum|base\s*case\s*desired\s*profit)\s*[:=]?\s*\$?\s*([\d,.]+)/i,
  ]);

  const monthlyInsurance = parseMoney(normalized, [
    /(?:monthly\s*insurance|kindlustus)\s*[:=]?\s*\$?\s*([\d,.]+)/i,
  ]);
  const monthlyUtilities = parseMoney(normalized, [
    /(?:monthly\s*utilities|kommunaal)\s*[:=]?\s*\$?\s*([\d,.]+)/i,
  ]);
  const monthlyTaxes = parseMoney(normalized, [
    /(?:monthly\s*taxes|kuu\s*maksud)\s*[:=]?\s*\$?\s*([\d,.]+)/i,
  ]);

  const hardMoneyRate = parsePercent(normalized, [
    /(?:hard\s*money\s*interest(?:\s*rate)?|hm\s*rate)\s*[:=]?\s*([\d.]+)\s*%?/i,
  ]);
  const hardMoneyPoints = parsePercent(normalized, [
    /(?:hard\s*money\s*points|hm\s*points)\s*[:=]?\s*([\d.]+)\s*%?/i,
  ]);
  const hardMoneyFees = parseMoney(normalized, [
    /(?:hard\s*money\s*fees|hm\s*fees)\s*[:=]?\s*\$?\s*([\d,.]+)/i,
  ]);

  const sellingCommission = parsePercent(normalized, [
    /(?:selling\s*commission)\s*[:=]?\s*([\d.]+)\s*%?/i,
  ]);
  const sellingClosingCost = parseMoney(normalized, [
    /(?:selling\s*closing(?:\s*cost)?)\s*[:=]?\s*\$?\s*([\d,.]+)/i,
  ]);
  const trrBuffer = parsePercent(normalized, [
    /(?:trr\s*buffer)\s*[:=]?\s*([\d.]+)\s*%?/i,
  ]);
  const staging = parseMoney(normalized, [
    /(?:staging(?:\s*and\s*design)?)\s*[:=]?\s*\$?\s*([\d,.]+)/i,
  ]);

  const addressMatch = normalized.match(
    /(?:address|aadress)\s*[:=]\s*([^\n]{8,80})/i,
  );

  const lower = normalized.toLowerCase();
  const hardNoHits = DEFAULT_BUY_BOX.hardNos.filter((item) => {
    const needle = item.toLowerCase();
    const idx = lower.indexOf(needle);
    if (idx < 0) return false;
    const window = lower.slice(Math.max(0, idx - 12), idx);
    if (/\b(not|no|pole|ei\s+ole|without)\s*$/i.test(window)) return false;
    return true;
  });

  return {
    purchase,
    arv,
    rehab,
    closing,
    beds,
    baths,
    sqft,
    rehabDays,
    marketDays,
    desiredProfit,
    monthlyInsurance,
    monthlyUtilities,
    monthlyTaxes,
    hardMoneyRate,
    hardMoneyPoints,
    hardMoneyFees,
    sellingCommission,
    sellingClosingCost,
    trrBuffer,
    staging,
    address: addressMatch?.[1]?.trim(),
    hardNoHits,
    rawMentions: {
      purchase,
      arv,
      rehab,
      closing,
      beds,
      baths,
      sqft,
      rehabDays,
      marketDays,
      desiredProfit,
    },
  };
}

function money(n?: number): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return new Intl.NumberFormat("et-EE", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

function money2(n?: number): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return new Intl.NumberFormat("et-EE", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(n);
}

function pct(n?: number): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return `${(n * 100).toFixed(1)}%`;
}

function assumptionsFromInputs(inputs: DealInputs): Partial<FlipCalcAssumptions> {
  return {
    closingCosts: inputs.closing ?? DEFAULT_FLIP_ASSUMPTIONS.closingCosts,
    rehabDays: inputs.rehabDays ?? DEFAULT_FLIP_ASSUMPTIONS.rehabDays,
    marketDays: inputs.marketDays ?? DEFAULT_FLIP_ASSUMPTIONS.marketDays,
    desiredProfit: inputs.desiredProfit ?? DEFAULT_FLIP_ASSUMPTIONS.desiredProfit,
    monthlyInsurance:
      inputs.monthlyInsurance ?? DEFAULT_FLIP_ASSUMPTIONS.monthlyInsurance,
    monthlyUtilities:
      inputs.monthlyUtilities ?? DEFAULT_FLIP_ASSUMPTIONS.monthlyUtilities,
    monthlyTaxes: inputs.monthlyTaxes ?? DEFAULT_FLIP_ASSUMPTIONS.monthlyTaxes,
    hardMoneyRate: inputs.hardMoneyRate ?? DEFAULT_FLIP_ASSUMPTIONS.hardMoneyRate,
    hardMoneyPoints:
      inputs.hardMoneyPoints ?? DEFAULT_FLIP_ASSUMPTIONS.hardMoneyPoints,
    hardMoneyFees: inputs.hardMoneyFees ?? DEFAULT_FLIP_ASSUMPTIONS.hardMoneyFees,
    sellingCommission:
      inputs.sellingCommission ?? DEFAULT_FLIP_ASSUMPTIONS.sellingCommission,
    sellingClosingCost:
      inputs.sellingClosingCost ?? DEFAULT_FLIP_ASSUMPTIONS.sellingClosingCost,
    trrBuffer: inputs.trrBuffer ?? DEFAULT_FLIP_ASSUMPTIONS.trrBuffer,
    staging: inputs.staging ?? DEFAULT_FLIP_ASSUMPTIONS.staging,
  };
}

/**
 * If listing only has purchase (+ maybe beds), estimate rehab/ARV for first pass.
 * Conservative: rehab ~35% of purchase, ARV ~ purchase/0.65 when missing.
 */
function withFlipDefaults(inputs: DealInputs): DealInputs {
  const next = { ...inputs };
  if (next.purchase && !next.rehab) {
    next.rehab = Math.round(next.purchase * 0.35);
  }
  if (next.purchase && !next.arv) {
    const rehab = next.rehab ?? Math.round(next.purchase * 0.35);
    next.arv = Math.round((next.purchase + rehab) / 0.7);
  }
  return next;
}

export function underwriteDeal(
  inputs: DealInputs,
  buyBox: BuyBox = DEFAULT_BUY_BOX,
): UnderwriteResult {
  const filled = withFlipDefaults(inputs);
  const assumptionPartials = assumptionsFromInputs(filled);
  const hasCore =
    filled.purchase != null && filled.arv != null && filled.rehab != null;

  let flipBase: FlipScenarioResult | undefined;
  let flipBest: FlipScenarioResult | undefined;
  let assumptions = {
    ...DEFAULT_FLIP_ASSUMPTIONS,
    ...assumptionPartials,
  };

  if (hasCore) {
    const flip = runFlipCalc({
      purchase: filled.purchase!,
      arv: filled.arv!,
      rehab: filled.rehab!,
      assumptions: assumptionPartials,
    });
    assumptions = flip.assumptions;
    flipBase = flip.base;
    flipBest = flip.best;
  }

  const allIn = flipBase?.totalCosts;
  const moaFlip = flipBase?.moa;
  const maoRoadmap =
    filled.arv != null && filled.rehab != null && flipBase
      ? filled.arv * buyBox.maxAllInPctOfArv -
        filled.rehab -
        flipBase.holdingCostsAndFees
      : undefined;
  const mao = moaFlip ?? maoRoadmap;

  const allInPctOfArv =
    allIn != null && filled.arv ? allIn / filled.arv : undefined;
  const equityPct = allInPctOfArv != null ? 1 - allInPctOfArv : undefined;
  const rehabPctOfPurchase =
    filled.purchase && filled.rehab ? filled.rehab / filled.purchase : undefined;

  const checks: CheckResult[] = [];

  if (flipBase) {
    checks.push({
      id: "desired_profit",
      label: `Total profit ≥ ${money(assumptions.desiredProfit)}`,
      status: flipBase.meetsDesiredProfit ? "pass" : "fail",
      detail: `Base ${money2(flipBase.profit)} · Best ${money2(flipBest?.profit)} · soovitud ${money(assumptions.desiredProfit)}.`,
    });
    checks.push({
      id: "moa_flip",
      label: "Ostuhind ≤ Flip Calc MAO",
      status: filled.purchase! <= flipBase.moa ? "pass" : "fail",
      detail: `MAO ${money(flipBase.moa)}; asking ${money(filled.purchase)}.`,
    });
  }

  if (allInPctOfArv != null) {
    checks.push({
      id: "all_in",
      label: "All-in ≤ 70% ARV",
      status: allInPctOfArv <= buyBox.maxAllInPctOfArv ? "pass" : "fail",
      detail: `Total costs ${money(allIn)} = ${pct(allInPctOfArv)} ARV-st.`,
    });
  } else {
    checks.push({
      id: "all_in",
      label: "All-in ≤ 70% ARV",
      status: "unknown",
      detail: "Vaja ostuhinda (lingist või PDF-ist).",
    });
  }

  if (rehabPctOfPurchase != null) {
    checks.push({
      id: "rehab_size",
      label: "Remont ≤ ~30–35% ostuhinnast",
      status:
        rehabPctOfPurchase <= 0.35
          ? "pass"
          : rehabPctOfPurchase <= 0.45
            ? "warn"
            : "fail",
      detail: `Remont ${money(filled.rehab)} = ${pct(rehabPctOfPurchase)} ostuhinnast.`,
    });
  }

  if (flipBase) {
    const months = flipBase.holdingDays / 30;
    checks.push({
      id: "timeline",
      label: `Holding ≤ ${buyBox.rehabMonthsMax} kuud`,
      status: months <= buyBox.rehabMonthsMax ? "pass" : "fail",
      detail: `${flipBase.rehabDays}p remont + ${flipBase.marketDays}p turg = ${flipBase.holdingDays}p.`,
    });
  }

  if (filled.beds != null || filled.baths != null) {
    const bedsOk = filled.beds == null || filled.beds >= buyBox.preferredBedsMin;
    const bathsOk =
      filled.baths == null || filled.baths >= buyBox.preferredBathsMin;
    checks.push({
      id: "type",
      label: "Eelistatud 3/2+",
      status: bedsOk && bathsOk ? "pass" : "warn",
      detail: `${filled.beds ?? "?"} bed / ${filled.baths ?? "?"} bath.`,
    });
  }

  checks.push({
    id: "hard_no",
    label: "Hard no lipud",
    status: filled.hardNoHits.length ? "fail" : "pass",
    detail: filled.hardNoHits.length
      ? `Leitud: ${filled.hardNoHits.join(", ")}`
      : "Flood zone / busy road / major structural ei leitud.",
  });

  checks.push({
    id: "comps",
    label: "Sold comps / ARV",
    status: inputs.arv != null ? "warn" : filled.arv != null ? "warn" : "unknown",
    detail:
      inputs.arv != null
        ? "ARV tuli allikast — kinnita sold comps eraldi."
        : filled.arv != null
          ? "ARV on hinnanguline (puudus allikast). Kinnita comps enne pakkumist."
          : "ARV puudub.",
  });

  const fails = checks.filter((c) => c.status === "fail").length;
  const warns = checks.filter((c) => c.status === "warn").length;

  let verdict: UnderwriteResult["verdict"] = "puudulik";
  let verdictLabel = "Andmed puudulikud";
  let summary =
    "Kleebi kuulutuse link (või lisa PDF). Miinimum: ostuhind. Flip Calc täidab holding/HM/müügikulud sheet’i vaikimisi.";

  if (hasCore && flipBase && allIn != null) {
    if (fails === 0 && warns <= 1) {
      verdict = "sobib";
      verdictLabel = "Sobib flipiks";
      summary = `Total profit ${money2(flipBase.profit)} (soovitud ${money(assumptions.desiredProfit)}). MAO ${money(flipBase.moa)}. Total costs ${money2(allIn)} · ${pct(allInPctOfArv)} ARV-st.`;
    } else if (fails === 0) {
      verdict = "piiriline";
      verdictLabel = "Piiriline — kontrolli numbreid";
      summary = `Kasum ${money2(flipBase.profit)}, MAO ${money(flipBase.moa)}. On hoiatusi (nt ARV/comps).`;
    } else if (flipBase.profit > 0) {
      verdict = "piiriline";
      verdictLabel = "Piiriline / praegu ei mahu";
      summary = `Kasum ${money2(flipBase.profit)} vs soovitud ${money(assumptions.desiredProfit)}. MAO ${money(flipBase.moa)}, asking ${money(filled.purchase)}.`;
    } else {
      verdict = "ei_sobi";
      verdictLabel = "Ei sobi flipiks";
      summary = `Kasum ${money2(flipBase.profit)}, MAO ${money(flipBase.moa)}. Jäta vahele või lange hinda.`;
    }
  }

  return {
    inputs: {
      ...filled,
      closing: assumptions.closingCosts,
      holding: flipBase?.holdingCostsAndFees,
    },
    assumptions,
    allIn,
    maoRoadmap,
    moaFlip,
    mao,
    allInPctOfArv,
    equityPct,
    rehabPctOfPurchase,
    flipBase,
    flipBest,
    verdict,
    verdictLabel,
    summary,
    checks,
  };
}

export function formatUnderwriteAnswer(
  question: string,
  result: UnderwriteResult,
): string {
  const q = question.toLowerCase();
  const lines: string[] = [];
  const b = result.flipBase;
  const a = result.assumptions;

  lines.push(`**${result.verdictLabel}**`);
  lines.push("");
  lines.push(result.summary);
  lines.push("");

  if (b) {
    lines.push("### Base case (Flip Calc)");
    lines.push(`- Purchase price: −${money2(b.purchase)}`);
    lines.push(`- Rehab: −${money2(b.rehab)}`);
    lines.push(`- Holding costs & fees: −${money2(b.holdingCostsAndFees)}`);
    lines.push(`- **Total costs: −${money2(b.totalCosts)}**`);
    lines.push(`- Expected ARV: ${money2(b.arv)}`);
    lines.push(`- Gross profit: ${money2(b.grossProfit)}`);
    lines.push(`- Selling commission: −${money2(b.sellingCommissionAmount)}`);
    lines.push(`- Closing + staging: −${money2(b.sellingClosingAndStaging)}`);
    lines.push(`- TRR buffer: −${money2(b.trrBufferAmount)}`);
    lines.push(`- **Total selling costs: −${money2(b.saleCostsTotal)}**`);
    lines.push(`- **Total profit: ${money2(b.profit)}**`);
    lines.push(`- **MAO: ${money(b.moa)}**`);
    if (result.flipBest) {
      lines.push(`- Best case profit: ${money2(result.flipBest.profit)}`);
    }
    lines.push("");
    lines.push(
      `Holding ${b.holdingDays}p (${b.rehabDays}+${b.marketDays}) · HM ${pct(a.hardMoneyRate)} / ${pct(a.hardMoneyPoints)} points`,
    );
  }

  lines.push("");
  lines.push("### Kontrollid");
  for (const check of result.checks) {
    const mark =
      check.status === "pass"
        ? "PASS"
        : check.status === "warn"
          ? "WARN"
          : check.status === "fail"
            ? "FAIL"
            : "?";
    lines.push(`- [${mark}] ${check.label}: ${check.detail}`);
  }

  if (q.includes("mao") || q.includes("moa") || q.includes("pakkum")) {
    lines.push("");
    lines.push(
      result.mao != null
        ? `Maksimumpakkumine (MAO): **${money(result.mao)}**.`
        : "MAO jaoks vaja ostuhinda + ARV/remonti (või vaikimisi hinnanguid).",
    );
  }

  lines.push("");
  lines.push(
    "_Flip Calc (Value Add Investing) + 0→10 buy box. Hariduslik, mitte investeerimisnõuanne._",
  );

  return lines.join("\n");
}
