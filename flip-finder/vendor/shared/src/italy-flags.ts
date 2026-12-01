/**
 * Italy-specific listing red flags from Idealista / Immobiliare copy.
 * Deterministic — used by mentor advice (LLM + offline fallback).
 */

export type LiquidityBand = "high" | "medium" | "low";

export type ItalyFlagKind =
  | "non_habitable_space"
  | "gpl_heating"
  | "energy_weak"
  | "low_liquidity"
  | "renovation"
  | "condo_fees";

export type ItalyFlag = {
  kind: ItalyFlagKind;
  label: string;
  /** Mentor-ready Estonian note. */
  note: string;
  evidence?: string;
};

const HIGH_LIQUIDITY =
  /\b(milano|milan|roma|rome|firenze|florence|bologna|torino|turin|napoli|naples|venezia|venice|verona|padova|padua|genova|genoa|trieste|brescia|bergamo|como|lecco|monza|portofino|rapallo|santa\s+margherita|cinque\s+terre|monterosso|vernazza|manarola|riomaggiore|portovenere|viareggio|forte\s+dei\s+marmi|rimini|riccione|sorrento|amalfi|positano|taormina|alghero|cagliari|palermo|catania|bari|lecce)\b/i;

const COASTAL =
  /\b(mare|seafront|lungomare|spiaggia|beach|lido|riviera|golfo|porto)\b/i;

const INLAND_VILLAGE =
  /\b(val\s+\w+|fontanabuona|entroterra|collina|montagna|borgo|paese|frazione|certenoli|cichero|abruzzo\s+interno)\b/i;

export function inferLiquidityBand(input: {
  city?: string;
  region?: string;
  address?: string;
  description?: string;
}): LiquidityBand {
  const hay = [input.city, input.region, input.address, input.description]
    .filter(Boolean)
    .join(" ");
  // Village / valley beats province names like "Genoa" in Idealista breadcrumbs.
  if (INLAND_VILLAGE.test(hay)) return "low";
  if (HIGH_LIQUIDITY.test(hay) || COASTAL.test(hay)) return "high";
  // Small comunes / inland regions without a tourist city hit → cautious.
  if (
    /\b(liguria|abruzzo|molise|basilicata|calabria|umbria|marche|piemonte|toscana|lazio)\b/i.test(
      hay,
    ) &&
    !HIGH_LIQUIDITY.test(hay)
  ) {
    return "low";
  }
  return "medium";
}

export function detectItalyListingFlags(input: {
  text?: string;
  city?: string;
  region?: string;
  address?: string;
  needsRenovation?: boolean;
  condoFeesMonthly?: number;
}): ItalyFlag[] {
  const text = (input.text ?? "").slice(0, 20_000);
  const flags: ItalyFlag[] = [];

  const space =
    text.match(
      /\b(attico|sottotetto|mansarda|taverna|cantina|seminterrato|basement|attic|cellar|pööning|kelder)s?\b/i,
    )?.[0] ?? null;
  if (space) {
    flags.push({
      kind: "non_habitable_space",
      label: "Pööning / kelder",
      evidence: space,
      note: `Tekstis on „${space}“ — Itaalias ei pruugi see olla ametlik eluruum (abitabilità). Seadustamine Catastos võib maksta palju aega ja raha; enne arvesta, kas pind on päriselt elamiseks lubatud.`,
    });
  }

  const heat =
    text.match(
      /\b(GPL|gpl|propane|propan(?:e|i)?|butane|butaan|gas\s+bombola|riscaldamento\s+autonomo\s+a\s+gas|individual\s+heating:\s*propane|puuduv\s+küte|senza\s+riscaldamento|no\s+heating)\b/i,
    )?.[0] ?? null;
  if (heat) {
    flags.push({
      kind: "gpl_heating",
      label: "Küte (GPL / propaan)",
      evidence: heat,
      note: `Küte tundub olevat ${heat.trim()} — ilma tsentraalse maagaasita (metano) võivad kõrvalkulud talvel üürniku või sind ise kõvasti hammustada. Küsi maaklerilt aastast küttekulu.`,
    });
  }

  const energyMissing =
    /\b(ECI\s+not\s+indicated|APE\s+non\s+indicat|classe\s+energetica\s+non|energy\s+efficiency\s+rating:\s*\(ECI\s+not|energiamärgis\s+(puudub|märkimata))\b/i.test(
      text,
    );
  const energyWeak =
    /\b(?:APE|classe\s+energetica|energy\s+(?:class|efficiency)|energiamärgis)[^\n]{0,40}\b([FG])\b/i.exec(
      text,
    );
  if (energyMissing) {
    flags.push({
      kind: "energy_weak",
      label: "Energiamärgis puudub",
      note: "Energiamärgis (APE) on märkimata — tihti peidab see nõrka soojustust. Enne pakkumist küsi APE klassi; G või F tähendab peaaegu kindlasti soojustus- või akende tööd.",
    });
  } else if (energyWeak) {
    flags.push({
      kind: "energy_weak",
      label: `Energiaklass ${energyWeak[1]}`,
      evidence: energyWeak[1],
      note: `Energiaklass ${energyWeak[1]} on nõrk — arvesta soojustuse, akende või kütte uuendamisega, muidu jäävad üüri kõrvalkulud kõrgeks.`,
    });
  }

  const liquidity = inferLiquidityBand({
    city: input.city,
    region: input.region,
    address: input.address,
    description: text,
  });
  if (liquidity === "low") {
    flags.push({
      kind: "low_liquidity",
      label: "Madal likviidsus",
      note: "Asukoht tundub sisemaa / väiksema nõudlusega — üürniku leidmine ja edasimüük võivad võtta kauem kui Milano või rannikukuurortis. Ära looda kiirele väljumisele.",
    });
  }

  const renoText =
    /\b(da\s+ristrutturare|ristrutturare|da\s+rifare|da\s+sistemare|da\s+completare|renovation|renoveeri|good\s+condition|second\s+hand|buono\s+stato)\b/i.test(
      text,
    );
  if (input.needsRenovation || /\b(da\s+ristrutturare|da\s+rifare|da\s+sistemare)\b/i.test(text)) {
    flags.push({
      kind: "renovation",
      label: "Remondivajadus",
      note: "Kuulutus viitab remondile (da ristrutturare / sarnane). Enne pakkumist küsi 2–3 kohalikku hinnapakkumist — paberil olev eelarve ja tegelik arve lähevad Itaalias tihti lahku.",
    });
  } else if (renoText && /\b(good\s+condition|buono\s+stato|second\s+hand)\b/i.test(text)) {
    // soft note only when attic conversion etc. — skip duplicate noise
  }

  const condoMatch = text.match(
    /\b(?:spese\s+condominiali|condominio|hoolduskulu|condo\s+fees?)[^\d]{0,20}(\d{1,5}(?:[.,]\d{1,2})?)\s*(?:€|eur)?/i,
  );
  if (
    (input.condoFeesMonthly != null && input.condoFeesMonthly > 0) ||
    condoMatch
  ) {
    const amt =
      input.condoFeesMonthly != null && input.condoFeesMonthly > 0
        ? input.condoFeesMonthly
        : Number((condoMatch?.[1] || "").replace(",", "."));
    flags.push({
      kind: "condo_fees",
      label: "Spese condominiali",
      evidence: Number.isFinite(amt) ? String(amt) : undefined,
      note: Number.isFinite(amt) && amt > 0
        ? `Ühistukulud umbes ${Math.round(amt).toLocaleString("et-EE")} € kuus — need tulevad üürist maha enne, kui midagi kätte jääb. Kontrolli, mis fondis on katus/fassaad.`
        : "Küsi spese condominiali (ühistukulud) — need söövad rahavoogu iga kuu, isegi kui üür tundub ilus.",
    });
  }

  return flags;
}
