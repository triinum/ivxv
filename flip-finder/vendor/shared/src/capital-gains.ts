/**
 * Italian residential capital gains (plusvalenza) — indicative estimate.
 *
 * Rules of thumb (persona fisica, fabbricato, private sale):
 * - Taxable if sold within 5 years of purchase/construction (TUIR art. 67 lit. b)
 * - Exempt if inherited (successione), or main home (abitazione principale) for
 *   most of the ownership period (seller or family)
 * - Optional substitute tax (imposta sostitutiva) 26% at the deed, instead of IRPEF
 * - Gain ≈ sale − purchase − documented costs (with invoices)
 *
 * Not covered in v1: Superbonus special rules, building land, business sellers.
 */

export const CAPITAL_GAINS_HOLD_YEARS = 5;
export const SUBSTITUTE_TAX_RATE = 0.26;

export type CapitalGainsInput = {
  salePrice: number;
  purchasePrice: number;
  /** Purchase taxes, notary, agency, value-adding works — with invoices. */
  documentedCosts?: number;
  /** Full years from purchase deed to sale (fractional ok). */
  yearsOwned: number;
  inherited?: boolean;
  /** Main home for most of the ownership period (seller or family). */
  mainHomeMostOfTime?: boolean;
};

export type CapitalGainsExemption =
  | "none"
  | "held-over-5-years"
  | "inherited"
  | "main-home"
  | "no-gain";

export type CapitalGainsResult = {
  salePrice: number;
  purchasePrice: number;
  documentedCosts: number;
  yearsOwned: number;
  taxableGain: number;
  /** Cost basis used (purchase + documented costs). */
  costBasis: number;
  exempt: boolean;
  exemption: CapitalGainsExemption;
  /** Estimated 26% substitute tax if opted at the deed. */
  substituteTax: number;
  substituteRate: number;
  /** Rough IRPEF note — we don't know the seller's bracket. */
  irpefNote: string;
  summaryEt: string;
  disclaimerEt: string;
};

function money(n: number): number {
  return Math.round(Math.max(0, n) || 0);
}

export function estimateCapitalGainsTax(
  input: CapitalGainsInput,
): CapitalGainsResult {
  const salePrice = money(input.salePrice);
  const purchasePrice = money(input.purchasePrice);
  const documentedCosts = money(input.documentedCosts ?? 0);
  const yearsOwned = Math.max(0, Number(input.yearsOwned) || 0);
  const inherited = Boolean(input.inherited);
  const mainHomeMostOfTime = Boolean(input.mainHomeMostOfTime);

  const costBasis = purchasePrice + documentedCosts;
  const rawGain = salePrice - costBasis;
  const taxableGain = Math.max(0, rawGain);

  let exemption: CapitalGainsExemption = "none";
  if (inherited) exemption = "inherited";
  else if (mainHomeMostOfTime) exemption = "main-home";
  else if (yearsOwned >= CAPITAL_GAINS_HOLD_YEARS) exemption = "held-over-5-years";
  else if (taxableGain <= 0) exemption = "no-gain";

  const exempt = exemption !== "none";
  const substituteTax = exempt
    ? 0
    : Math.round(taxableGain * SUBSTITUTE_TAX_RATE);

  const summaryEt = exempt
    ? exemption === "inherited"
      ? "Pärandiga saadud maja pealt plusvalenzat tavaliselt ei maksta."
      : exemption === "main-home"
        ? "Kui see oli enamiku ajast peamine elukoht (sina või pere), jääb plusvalenza maksuvabaks."
        : exemption === "held-over-5-years"
          ? `Ostust on möödas vähemalt ${CAPITAL_GAINS_HOLD_YEARS} aastat — eraomandi elamu müügikasum on tavaliselt maksuvaba.`
          : "Müügihind ei ületa ostuhinda + dokumenteeritud kulusid — maksustatavat kasumit ei teki."
    : `Ostust on möödas ${yearsOwned.toLocaleString("et-EE", { maximumFractionDigits: 1 })} a (< ${CAPITAL_GAINS_HOLD_YEARS}). Maksustatav kasum umbes ${taxableGain.toLocaleString("et-EE")} €; asendusmaks 26% ≈ ${substituteTax.toLocaleString("et-EE")} €, kui valid selle notari juures.`;

  return {
    salePrice,
    purchasePrice,
    documentedCosts,
    yearsOwned,
    taxableGain: exempt ? 0 : taxableGain,
    costBasis,
    exempt,
    exemption,
    substituteTax,
    substituteRate: SUBSTITUTE_TAX_RATE,
    irpefNote:
      "Kui asendusmaksu ei vali, läheb kasum IRPEF-i (astmeline, kuni ~43%). 26% valik tuleb teha rogitol notari juures.",
    summaryEt,
    disclaimerEt:
      "Hinnanguline. Põhineb TUIR art. 67 / asendusmaks 26% reeglitel (eraisik, elamu). Ei asenda notari ega raamatupidaja arvamust — kontrolli alati enne tehingut. Superbonus jt erireeglid võivad pilti muuta.",
  };
}
