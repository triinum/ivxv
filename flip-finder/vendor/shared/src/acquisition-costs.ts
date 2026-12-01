/**
 * Italian residential purchase closing costs (compravendita).
 * Defaults target foreign/second-home investors buying from a private seller.
 *
 * Notes (working estimates — confirm with notaio):
 * - Seconda casa, private seller: imposta di registro 9% + fixed €50+€50
 * - Prima casa: registro 2% (+ fixed taxes)
 * - From developer (IVA): IVA 10%/22%, registro/ipotecaria/catastale €200 each
 * - Notary fee is an onorario + 22% IVA (simplified schedule)
 * - Agency (provvigione) often ~3% + 22% IVA on the buyer's side
 * - Prezzo-valore: registro on cadastral base when rendita is known
 */

export type PurchaseProfile = "seconda-casa" | "prima-casa" | "da-costruttore";

export type AcquisitionCostGroup =
  | "taxes"
  | "notary"
  | "agency"
  | "mortgage"
  | "other";

export type AcquisitionLine = {
  key: string;
  label: string;
  amount: number;
  note: string;
  group: AcquisitionCostGroup;
};

export type AcquisitionBreakdown = {
  profile: PurchaseProfile;
  purchasePrice: number;
  loanAmount: number;
  includeAgency: boolean;
  lines: AcquisitionLine[];
  byGroup: Record<AcquisitionCostGroup, number>;
  taxesTotal: number;
  notaryTotal: number;
  agencyTotal: number;
  mortgageClosingTotal: number;
  otherTotal: number;
  total: number;
  /** total / purchasePrice */
  totalPct: number;
  allInCost: number;
  /** Tax base used for registro (price or prezzo-valore). */
  taxBase: number;
  prezzoValoreApplied: boolean;
  note: string;
};

export type AcquisitionInput = {
  purchasePrice: number;
  profile?: PurchaseProfile;
  /** Buyer-side agency fee (provvigione). Default true for portal deals. */
  includeAgency?: boolean;
  agencyPct?: number;
  /** Mortgage principal at closing (0 = cash). */
  loanAmount?: number;
  /**
   * Rendita catastale (€/year). When set for private-seller deals, registro
   * uses prezzo-valore base: rendita × 1.05 × 120 (prima casa × 110).
   */
  cadastralIncome?: number;
  /** Force prezzo-valore when cadastralIncome is set (default true). */
  usePrezzoValore?: boolean;
  /** Extra buffer for foreign buyer (translations, wire, CF help). */
  includeForeignExtras?: boolean;
};

const FIXED_PRIVATE_TAX = 50;
const FIXED_IVA_DEED = 200;
const AGENCY_DEFAULT_PCT = 0.03;
const AGENCY_VAT = 0.22;
const NOTARY_VAT = 0.22;
const VISURA_VOLTURA = 280;
const FOREIGN_EXTRAS = 600;

export const ACQUISITION_GROUP_LABELS: Record<AcquisitionCostGroup, string> = {
  taxes: "Maksud",
  notary: "Notar",
  agency: "Maakler",
  mortgage: "Laen / hüpoteek",
  other: "Muud sulgemiskulud",
};

/** Simplified notary onorario schedule (ex-VAT), typical residential. */
export function estimateNotaryFee(price: number): number {
  const p = Math.max(0, price);
  let fee: number;
  if (p <= 50_000) fee = 1_800;
  else if (p <= 100_000) fee = 1_800 + (p - 50_000) * 0.012;
  else if (p <= 250_000) fee = 2_400 + (p - 100_000) * 0.008;
  else if (p <= 500_000) fee = 3_600 + (p - 250_000) * 0.005;
  else fee = 4_850 + (p - 500_000) * 0.003;
  return Math.round(Math.min(12_000, Math.max(1_500, fee)));
}

/** Prezzo-valore cadastral tax base (private residential buyer). */
export function prezzoValoreBase(
  cadastralIncome: number,
  profile: PurchaseProfile,
): number {
  const rendita = Math.max(0, cadastralIncome || 0);
  const mult = profile === "prima-casa" ? 110 : 120;
  return Math.round(rendita * 1.05 * mult);
}

function emptyGroups(): Record<AcquisitionCostGroup, number> {
  return { taxes: 0, notary: 0, agency: 0, mortgage: 0, other: 0 };
}

/**
 * Full buyer closing-cost breakdown for Italian residential purchase.
 * Always returns every typical line (mortgage lines are 0 when cash).
 */
export function acquisitionCosts(input: AcquisitionInput): AcquisitionBreakdown {
  const purchasePrice = Math.max(0, input.purchasePrice || 0);
  const profile = input.profile ?? "seconda-casa";
  const includeAgency = input.includeAgency ?? true;
  const agencyPct = input.agencyPct ?? AGENCY_DEFAULT_PCT;
  const loanAmount = Math.max(0, input.loanAmount ?? 0);
  const cadastralIncome = Math.max(0, input.cadastralIncome ?? 0);
  const includeForeignExtras = Boolean(input.includeForeignExtras);
  const wantPrezzoValore =
    (input.usePrezzoValore ?? true) &&
    cadastralIncome > 0 &&
    profile !== "da-costruttore";

  const lines: AcquisitionLine[] = [];
  let taxBase = purchasePrice;
  let prezzoValoreApplied = false;

  if (profile === "da-costruttore") {
    const ivaPct = 0.1;
    const iva = Math.round(purchasePrice * ivaPct);
    lines.push({
      key: "iva",
      label: "IVA (uusarendus, 10%)",
      amount: iva,
      note: "Ost arendajalt — eluruumi IVA tavaliselt 10% (luksus 22%).",
      group: "taxes",
    });
    lines.push({
      key: "registro",
      label: "Imposta di registro (fikseeritud)",
      amount: FIXED_IVA_DEED,
      note: "IVA tehingul on registro fikseeritud €200.",
      group: "taxes",
    });
    lines.push({
      key: "ipotecaria",
      label: "Imposta ipotecaria (fikseeritud)",
      amount: FIXED_IVA_DEED,
      note: "Fikseeritud €200.",
      group: "taxes",
    });
    lines.push({
      key: "catastale",
      label: "Imposta catastale (fikseeritud)",
      amount: FIXED_IVA_DEED,
      note: "Fikseeritud €200.",
      group: "taxes",
    });
  } else {
    const registroPct = profile === "prima-casa" ? 0.02 : 0.09;
    if (wantPrezzoValore) {
      taxBase = prezzoValoreBase(cadastralIncome, profile);
      prezzoValoreApplied = true;
    }
    const registroRaw = Math.round(taxBase * registroPct);
    const registro = Math.max(1_000, registroRaw);
    lines.push({
      key: "registro",
      label:
        profile === "prima-casa"
          ? "Imposta di registro (prima casa, 2%)"
          : "Imposta di registro (seconda casa, 9%)",
      amount: registro,
      note: prezzoValoreApplied
        ? `Prezzo-valore: rendita ${Math.round(cadastralIncome).toLocaleString("et-EE")} € × 1,05 × ${profile === "prima-casa" ? 110 : 120} = ${taxBase.toLocaleString("et-EE")} € (min registro 1 000 €).`
        : "Hinnang ostuhinnalt. Kui tead rendita catastale, kasuta prezzo-valore — tihti soodsam.",
      group: "taxes",
    });
    lines.push({
      key: "ipotecaria",
      label: "Imposta ipotecaria",
      amount: FIXED_PRIVATE_TAX,
      note: "Fikseeritud €50 eraisikute tehingul.",
      group: "taxes",
    });
    lines.push({
      key: "catastale",
      label: "Imposta catastale",
      amount: FIXED_PRIVATE_TAX,
      note: "Fikseeritud €50 eraisikute tehingul.",
      group: "taxes",
    });
  }

  const notaryFee = estimateNotaryFee(purchasePrice);
  const notaryVat = Math.round(notaryFee * NOTARY_VAT);
  lines.push({
    key: "notary",
    label: "Notari tasu (onorario)",
    amount: notaryFee,
    note: "Hinnanguline onorario — kinnita notariga.",
    group: "notary",
  });
  lines.push({
    key: "notary-vat",
    label: "Notari IVA (22%)",
    amount: notaryVat,
    note: "Käibemaks notari teenusele.",
    group: "notary",
  });

  const agencyFee =
    includeAgency && agencyPct > 0
      ? Math.round(purchasePrice * agencyPct)
      : 0;
  const agencyVat = Math.round(agencyFee * AGENCY_VAT);
  lines.push({
    key: "agency",
    label: `Maakleritasu (${Math.round(agencyPct * 100)}%)`,
    amount: agencyFee,
    note: includeAgency
      ? "Ostja-poolne provvigione (tüüpiline Idealista/Immobiliare tehing)."
      : "Maakler välja lülitatud — kui maksad ise, pane linnuke tagasi.",
    group: "agency",
  });
  lines.push({
    key: "agency-vat",
    label: "Maakleritasu IVA (22%)",
    amount: agencyVat,
    note: includeAgency
      ? "Käibemaks maakleritasule."
      : "0 €, sest maakleritasu pole arvestatud.",
    group: "agency",
  });

  const mortgageTax =
    loanAmount > 0 ? Math.round(loanAmount * 0.0025) : 0;
  const bankFees =
    loanAmount > 0 ? Math.round(loanAmount * 0.005 + 400) : 0;
  lines.push({
    key: "mortgage-tax",
    label: "Imposta sostitutiva hüpoteegile (0,25%)",
    amount: mortgageTax,
    note:
      loanAmount > 0
        ? `Laenusummalt ${Math.round(loanAmount).toLocaleString("et-EE")} € (tüüpiline seconda casa).`
        : "0 € sularahaga — ilmub, kui paned laenu % peale.",
    group: "mortgage",
  });
  lines.push({
    key: "bank-fees",
    label: "Panga kulud (istruttoria + perizia)",
    amount: bankFees,
    note:
      loanAmount > 0
        ? "Hinnang: ~0,5% + ~€400 ekspertiis."
        : "0 € sularahaga — lisandub mutuo peale.",
    group: "mortgage",
  });

  lines.push({
    key: "visura-voltura",
    label: "Visura / voltura / registritasud",
    amount: VISURA_VOLTURA,
    note: "Catasto voltura, visuurad, registreerimise kõrvalkulud (hinnang).",
    group: "other",
  });

  lines.push({
    key: "foreign-extras",
    label: "Välismaalase lisad (tõlked / abi)",
    amount: includeForeignExtras ? FOREIGN_EXTRAS : 0,
    note: includeForeignExtras
      ? "Tõlked, ülekanded, abi codice fiscale / dokumendiga — jäme puhver."
      : "0 € — lülita sisse, kui ostad välismaalasena ja vajad abi.",
    group: "other",
  });

  const byGroup = emptyGroups();
  for (const line of lines) byGroup[line.group] += line.amount;

  const taxesTotal = byGroup.taxes;
  const notaryTotal = byGroup.notary;
  const agencyTotal = byGroup.agency;
  const mortgageClosingTotal = byGroup.mortgage;
  const otherTotal = byGroup.other;
  const total = lines.reduce((s, l) => s + l.amount, 0);

  return {
    profile,
    purchasePrice,
    loanAmount,
    includeAgency,
    lines,
    byGroup,
    taxesTotal,
    notaryTotal,
    agencyTotal,
    mortgageClosingTotal,
    otherTotal,
    total,
    totalPct: purchasePrice > 0 ? total / purchasePrice : 0,
    allInCost: purchasePrice + total,
    taxBase,
    prezzoValoreApplied,
    note: prezzoValoreApplied
      ? "Kõik tüüpilised sulgemiskulud prezzo-valore baasil. Hinnanguline — kinnita notariga."
      : "Kõik tüüpilised sulgemiskulud (maksud, notar, maakler, laen, registrid). Hinnanguline — kinnita notariga.",
  };
}

/** Ratio used in yield math (closing costs / price). */
export function acquisitionCostRatio(input: AcquisitionInput): number {
  const b = acquisitionCosts(input);
  return b.purchasePrice > 0 ? b.total / b.purchasePrice : 0;
}
