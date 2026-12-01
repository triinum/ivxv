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
 */

export type PurchaseProfile = "seconda-casa" | "prima-casa" | "da-costruttore";

export type AcquisitionLine = {
  key: string;
  label: string;
  amount: number;
  note: string;
};

export type AcquisitionBreakdown = {
  profile: PurchaseProfile;
  purchasePrice: number;
  loanAmount: number;
  includeAgency: boolean;
  lines: AcquisitionLine[];
  taxesTotal: number;
  notaryTotal: number;
  agencyTotal: number;
  mortgageClosingTotal: number;
  total: number;
  /** total / purchasePrice */
  totalPct: number;
  allInCost: number;
  /** Tax base used for registro (price or prezzo-valore). */
  taxBase: number;
  prezzoValoreApplied: boolean;
  note: string;
};

/** Prezzo-valore cadastral tax base (private residential buyer). */
export function prezzoValoreBase(
  cadastralIncome: number,
  profile: PurchaseProfile,
): number {
  const rendita = Math.max(0, cadastralIncome || 0);
  const mult = profile === "prima-casa" ? 110 : 120;
  return Math.round(rendita * 1.05 * mult);
}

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
};

const FIXED_PRIVATE_TAX = 50;
const FIXED_IVA_DEED = 200;
const AGENCY_DEFAULT_PCT = 0.03;
const AGENCY_VAT = 0.22;
const NOTARY_VAT = 0.22;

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

/**
 * Full buyer closing-cost breakdown for Italian residential purchase.
 */
export function acquisitionCosts(input: AcquisitionInput): AcquisitionBreakdown {
  const purchasePrice = Math.max(0, input.purchasePrice || 0);
  const profile = input.profile ?? "seconda-casa";
  const includeAgency = input.includeAgency ?? true;
  const agencyPct = input.agencyPct ?? AGENCY_DEFAULT_PCT;
  const loanAmount = Math.max(0, input.loanAmount ?? 0);
  const cadastralIncome = Math.max(0, input.cadastralIncome ?? 0);
  const wantPrezzoValore =
    (input.usePrezzoValore ?? true) &&
    cadastralIncome > 0 &&
    profile !== "da-costruttore";

  const lines: AcquisitionLine[] = [];
  let taxBase = purchasePrice;
  let prezzoValoreApplied = false;

  if (profile === "da-costruttore") {
    const ivaPct = 0.1; // residential from builder often 10%
    const iva = Math.round(purchasePrice * ivaPct);
    lines.push({
      key: "iva",
      label: "IVA (uusarendus, 10%)",
      amount: iva,
      note: "Ost arendajalt — eluruumi IVA tavaliselt 10% (luksus 22%).",
    });
    lines.push({
      key: "registro",
      label: "Imposta di registro (fikseeritud)",
      amount: FIXED_IVA_DEED,
      note: "IVA tehingul on registro fikseeritud €200.",
    });
    lines.push({
      key: "ipotecaria",
      label: "Imposta ipotecaria (fikseeritud)",
      amount: FIXED_IVA_DEED,
      note: "Fikseeritud €200.",
    });
    lines.push({
      key: "catastale",
      label: "Imposta catastale (fikseeritud)",
      amount: FIXED_IVA_DEED,
      note: "Fikseeritud €200.",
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
    });
    lines.push({
      key: "ipotecaria",
      label: "Imposta ipotecaria",
      amount: FIXED_PRIVATE_TAX,
      note: "Fikseeritud €50 eraisikute tehingul.",
    });
    lines.push({
      key: "catastale",
      label: "Imposta catastale",
      amount: FIXED_PRIVATE_TAX,
      note: "Fikseeritud €50 eraisikute tehingul.",
    });
  }

  const notaryFee = estimateNotaryFee(purchasePrice);
  const notaryVat = Math.round(notaryFee * NOTARY_VAT);
  lines.push({
    key: "notary",
    label: "Notari tasu (onorario)",
    amount: notaryFee,
    note: "Hinnanguline onorario — kinnita notariga.",
  });
  lines.push({
    key: "notary-vat",
    label: "Notari IVA (22%)",
    amount: notaryVat,
    note: "Käibemaks notari teenusele.",
  });

  if (includeAgency && agencyPct > 0) {
    const agencyFee = Math.round(purchasePrice * agencyPct);
    const agencyVat = Math.round(agencyFee * AGENCY_VAT);
    lines.push({
      key: "agency",
      label: `Maakleritasu (${Math.round(agencyPct * 100)}%)`,
      amount: agencyFee,
      note: "Ostja-poolne provvigione (tüüpiline Idealista/Immobiliare tehing).",
    });
    lines.push({
      key: "agency-vat",
      label: "Maakleritasu IVA (22%)",
      amount: agencyVat,
      note: "Käibemaks maakleritasule.",
    });
  }

  if (loanAmount > 0) {
    const mortgageTax = Math.round(loanAmount * 0.0025);
    const bankFees = Math.round(loanAmount * 0.005 + 400);
    lines.push({
      key: "mortgage-tax",
      label: "Imposta sostitutiva / ipoteca (0,25%)",
      amount: mortgageTax,
      note: "Hüpoteegi registreerimise maks laenusummalt (tüüpiline teine kodu).",
    });
    lines.push({
      key: "bank-fees",
      label: "Panga kulud (istruttoria + perizia)",
      amount: bankFees,
      note: "Hinnang: ~0,5% + ~€400 ekspertiis.",
    });
  }

  const taxesTotal = lines
    .filter((l) =>
      ["registro", "ipotecaria", "catastale", "iva", "mortgage-tax"].includes(
        l.key,
      ),
    )
    .reduce((s, l) => s + l.amount, 0);
  const notaryTotal = lines
    .filter((l) => l.key === "notary" || l.key === "notary-vat")
    .reduce((s, l) => s + l.amount, 0);
  const agencyTotal = lines
    .filter((l) => l.key === "agency" || l.key === "agency-vat")
    .reduce((s, l) => s + l.amount, 0);
  const mortgageClosingTotal = lines
    .filter((l) => l.key === "mortgage-tax" || l.key === "bank-fees")
    .reduce((s, l) => s + l.amount, 0);
  const total = lines.reduce((s, l) => s + l.amount, 0);

  return {
    profile,
    purchasePrice,
    loanAmount,
    includeAgency,
    lines,
    taxesTotal,
    notaryTotal,
    agencyTotal,
    mortgageClosingTotal,
    total,
    totalPct: purchasePrice > 0 ? total / purchasePrice : 0,
    allInCost: purchasePrice + total,
    taxBase,
    prezzoValoreApplied,
    note: prezzoValoreApplied
      ? "Itaalia ostukulud prezzo-valore baasil (registro catastale väärtuselt). Hinnanguline — kinnita notariga."
      : "Itaalia ostukulud (notar, maksud, maakler, laen). Hinnanguline — lõplikud summad kinnitab notaio / pank.",
  };
}

/** Ratio used in yield math (closing costs / price). */
export function acquisitionCostRatio(input: AcquisitionInput): number {
  const b = acquisitionCosts(input);
  return b.purchasePrice > 0 ? b.total / b.purchasePrice : 0;
}
