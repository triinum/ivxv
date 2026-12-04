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
  allIn?: number;
  mao?: number;
  allInPctOfArv?: number;
  equityPct?: number;
  rehabPctOfPurchase?: number;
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

/** Pull likely deal numbers from listing / estimate PDF text. */
export function extractDealInputs(text: string): DealInputs {
  const normalized = text.replace(/\u00a0/g, " ");

  const purchase = parseMoney(normalized, [
    /(?:asking\s*price|ostuhind|hind|purchase(?:\s*price)?|list(?:ing)?\s*price)\s*[:=]?\s*\$?\s*([\d,.]+)/i,
    /\$\s*([\d,]{4,})(?:\s*(?:asking|list|ost))/i,
  ]);

  const arv = parseMoney(normalized, [
    /(?:after[\s-]?repair\s*value|j\u00e4relv\u00e4\u00e4rtus)\s*[:=~-]?\s*\$\s*([\d,.]+)/i,
    /\barv\b[^\n$]{0,40}\$\s*([\d,.]+)/i,
    /(?:sold\s+comps?[^\n$]{0,40})\$\s*([\d,.]+)/i,
  ]);

  const rehab = parseMoney(normalized, [
    /(?:rehab(?:\s*estimate)?|remont(?:i)?(?:\s*hinnang)?|repairs?)\s*[:=~-]?\s*\$?\s*([\d,.]+)/i,
    /\$\s*([\d,.]+)\s*(?:rehab|remont)/i,
  ]);

  // Prefer combined "Closing + holding estimate: $7,500" before single fields.
  const closingHolding = parseMoney(normalized, [
    /closing\s*\+\s*holding[^\d$]{0,40}\$?\s*([\d,.]+)/i,
  ]);

  let closing = parseMoney(normalized, [
    /(?:buy[\s-]?side\s*)?closing(?:\s*costs?)?\s*[:=~-]?\s*\$?\s*([\d,.]+)/i,
    /(?:ostja\s*closing)\s*[:=~-]?\s*\$?\s*([\d,.]+)/i,
  ]);

  let holding = parseMoney(normalized, [
    /(?:holding(?:\s*costs?)?)\s*[:=~-]?\s*\$?\s*([\d,.]+)/i,
  ]);

  if (closingHolding && closing == null && holding == null) {
    closing = Math.round(closingHolding * 0.4);
    holding = Math.round(closingHolding * 0.6);
  } else if (closingHolding && holding != null && closing == null) {
    // "Closing + holding estimate" often matched holding alone first
    closing = Math.round(closingHolding * 0.4);
    holding = Math.round(closingHolding * 0.6);
  }

  const rentMonthly = parseMoney(normalized, [
    /(?:rent(?:al)?\s*comps?|post[\s-]?rehab\s*rent|\u00fc\u00fcr|rent)\s*[:=~-]?\s*\$?\s*([\d,.]+)/i,
    /\$\s*([\d,.]+)\s*(?:\/\s*month|\/\s*kuu|per\s*month)/i,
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

  const lower = normalized.toLowerCase();
  const hardNoHits = DEFAULT_BUY_BOX.hardNos.filter((item) => {
    const needle = item.toLowerCase();
    const idx = lower.indexOf(needle);
    if (idx < 0) return false;
    const window = lower.slice(Math.max(0, idx - 12), idx);
    // Ignore negated mentions: "not flood zone", "pole üleujutusoht"
    if (/\b(not|no|pole|ei\s+ole|without)\s*$/i.test(window)) return false;
    return true;
  });

  const closingCost = closing;
  const holdingCost = holding;

  return {
    purchase,
    arv,
    rehab,
    closing: closingCost,
    holding: holdingCost,
    rentMonthly,
    beds,
    baths,
    sqft,
    hardNoHits,
    rawMentions: {
      purchase,
      arv,
      rehab,
      closing: closingCost,
      holding: holdingCost,
      rentMonthly,
      beds,
      baths,
      sqft,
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

function pct(n?: number): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return `${(n * 100).toFixed(1)}%`;
}

export function underwriteDeal(
  inputs: DealInputs,
  buyBox: BuyBox = DEFAULT_BUY_BOX,
): UnderwriteResult {
  const closing = inputs.closing ?? (inputs.purchase ? inputs.purchase * 0.03 : undefined);
  const holding = inputs.holding ?? (inputs.rehab ? inputs.rehab * 0.15 : undefined);

  const hasCore =
    inputs.purchase != null && inputs.arv != null && inputs.rehab != null;

  const allIn =
    hasCore && closing != null && holding != null
      ? inputs.purchase! + inputs.rehab! + closing + holding
      : undefined;

  const mao =
    inputs.arv != null && inputs.rehab != null && closing != null && holding != null
      ? inputs.arv * buyBox.maxAllInPctOfArv - inputs.rehab - closing - holding
      : undefined;

  const allInPctOfArv =
    allIn != null && inputs.arv ? allIn / inputs.arv : undefined;
  const equityPct =
    allInPctOfArv != null ? 1 - allInPctOfArv : undefined;
  const rehabPctOfPurchase =
    inputs.purchase && inputs.rehab
      ? inputs.rehab / inputs.purchase
      : undefined;

  const checks: CheckResult[] = [];

  if (allInPctOfArv != null) {
    checks.push({
      id: "all_in",
      label: "All-in ≤ 70% ARV",
      status: allInPctOfArv <= buyBox.maxAllInPctOfArv ? "pass" : "fail",
      detail: `All-in ${money(allIn)} = ${pct(allInPctOfArv)} ARV-st (eesmärk ≤ ${pct(buyBox.maxAllInPctOfArv)}).`,
    });
  } else {
    checks.push({
      id: "all_in",
      label: "All-in ≤ 70% ARV",
      status: "unknown",
      detail: "Vaja ostuhinda, ARV-d, remonti (+ closing/holding).",
    });
  }

  if (mao != null && inputs.purchase != null) {
    const ok = inputs.purchase <= mao;
    checks.push({
      id: "mao",
      label: "Ostuhind ≤ MAO",
      status: ok ? "pass" : "fail",
      detail: `MAO ${money(mao)}; asking ${money(inputs.purchase)}${ok ? "" : " — üle maksimumi"}.`,
    });
  } else {
    checks.push({
      id: "mao",
      label: "Ostuhind ≤ MAO",
      status: "unknown",
      detail: "MAO jaoks vaja ARV + remont + closing + holding.",
    });
  }

  if (rehabPctOfPurchase != null) {
    checks.push({
      id: "rehab_size",
      label: "Remont ≤ ~30% ostuhinnast",
      status:
        rehabPctOfPurchase <= buyBox.rehabPctOfPurchaseMax
          ? "pass"
          : rehabPctOfPurchase <= buyBox.rehabPctOfPurchaseMax * 1.25
            ? "warn"
            : "fail",
      detail: `Remont ${money(inputs.rehab)} = ${pct(rehabPctOfPurchase)} ostuhinnast.`,
    });
  }

  if (inputs.beds != null || inputs.baths != null) {
    const bedsOk =
      inputs.beds == null || inputs.beds >= buyBox.preferredBedsMin;
    const bathsOk =
      inputs.baths == null || inputs.baths >= buyBox.preferredBathsMin;
    checks.push({
      id: "type",
      label: "Eelistatud 3/2+",
      status: bedsOk && bathsOk ? "pass" : "warn",
      detail: `Leitud ${inputs.beds ?? "?"} bed / ${inputs.baths ?? "?"} bath.`,
    });
  }

  if (inputs.hardNoHits.length) {
    checks.push({
      id: "hard_no",
      label: "Hard no lipud",
      status: "fail",
      detail: `PDF mainib: ${inputs.hardNoHits.join(", ")}.`,
    });
  } else {
    checks.push({
      id: "hard_no",
      label: "Hard no lipud",
      status: "pass",
      detail: "Tekstis ei leitud flood zone / busy road / major structural jms.",
    });
  }

  checks.push({
    id: "comps",
    label: "Sold comps kontroll",
    status: inputs.arv != null ? "warn" : "unknown",
    detail:
      inputs.arv != null
        ? "ARV on PDF-is, aga sold comps (90 päeva, sama bed/bath/naabruskond) tuleb eraldi kinnitada."
        : "ARV puudub — ilma sold comps'ita ei saa tehingut hinnata.",
  });

  const fails = checks.filter((c) => c.status === "fail").length;
  const warns = checks.filter((c) => c.status === "warn").length;
  const unknowns = checks.filter((c) => c.status === "unknown").length;

  let verdict: UnderwriteResult["verdict"] = "puudulik";
  let verdictLabel = "Andmed puudulikud";
  let summary =
    "PDF-ist ei saanud piisavalt numbreid. Lisa ostuhind, ARV (sold comps), remondi hinnang ning soovitavalt closing + holding.";

  if (hasCore && allIn != null && mao != null) {
    if (fails === 0 && warns <= 1) {
      verdict = "sobib";
      verdictLabel = "Sobib flipiks (buy boxi järgi)";
      summary = `Numbrid mahuvad Stage 0 buy boxi sisse. All-in ${money(allIn)} (${pct(allInPctOfArv)} ARV-st), MAO ${money(mao)}. Enne pakkumist kinnita sold comps ja remondiskoop rida-realt.`;
    } else if (fails === 0) {
      verdict = "piiriline";
      verdictLabel = "Piiriline — kontrolli enne pakkumist";
      summary = `Tehing võib töötada, aga on hoiatusi. All-in ${money(allIn)}, MAO ${money(mao)}. Käi comps ja skoop üle; ära painuta buy boxi.`;
    } else if (fails >= 1 && (allInPctOfArv ?? 1) <= 0.78) {
      verdict = "piiriline";
      verdictLabel = "Piiriline / praegu ei mahu";
      summary = `Praeguste numbritega ei ole see puhas pass. All-in ${money(allIn)}, MAO ${money(mao)}. Lange hinda või vähenda riski — või liigu järgmise objekti juurde.`;
    } else {
      verdict = "ei_sobi";
      verdictLabel = "Ei sobi (buy boxi järgi)";
      summary = `All-in ${money(allIn)} vs ARV ${money(inputs.arv)} (${pct(allInPctOfArv)}). MAO oleks ${money(mao)}, asking ${money(inputs.purchase)}. Esimene flipp peab olema konservatiivne — jäta vahele.`;
    }
  } else if (unknowns >= 2 && !hasCore) {
    verdict = "puudulik";
  }

  return {
    inputs: {
      ...inputs,
      closing,
      holding,
    },
    allIn,
    mao,
    allInPctOfArv,
    equityPct,
    rehabPctOfPurchase,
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

  lines.push(`**${result.verdictLabel}**`);
  lines.push("");
  lines.push(result.summary);
  lines.push("");
  lines.push("### Numbrid PDF-ist / eeldustest");
  lines.push(`- Ostuhind: ${money(result.inputs.purchase)}`);
  lines.push(`- ARV: ${money(result.inputs.arv)}`);
  lines.push(`- Remont: ${money(result.inputs.rehab)}`);
  lines.push(`- Closing: ${money(result.inputs.closing)}`);
  lines.push(`- Holding: ${money(result.inputs.holding)}`);
  lines.push(`- All-in: ${money(result.allIn)}`);
  lines.push(`- MAO: ${money(result.mao)}`);
  if (result.allInPctOfArv != null) {
    lines.push(`- All-in / ARV: ${pct(result.allInPctOfArv)}`);
  }
  lines.push("");
  lines.push("### Buy boxi kontroll");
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

  if (q.includes("mao") || q.includes("pakkum")) {
    lines.push("");
    lines.push(
      result.mao != null
        ? `Sinu maksimumpakkumine (MAO) enne müüjaga rääkimist: **${money(result.mao)}**. Ära mine üle.`
        : "MAO arvutamiseks vaja ARV, remonti, closingut ja holdingut.",
    );
  }

  lines.push("");
  lines.push(
    "_Hariduslik analüüs Cam Burke'i 0→10 roadmapi Stage 0/1 reeglite järgi. See ei ole investeerimisnõuanne._",
  );

  return lines.join("\n");
}
