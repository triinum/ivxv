import type { OmiComparison } from "./omi-bands";
import type { Listing } from "./types";

export type DealVerdict = "go" | "conditional" | "no-go";

export type DealMemo = {
  verdict: DealVerdict;
  score: number;
  title: string;
  summary: string;
  bullets: string[];
};

export type DealMemoInput = {
  listing: Listing;
  offer: number;
  rentPerM2: number;
  netYield: number | null;
  cashflow: number;
  renoTotal: number;
  omi: OmiComparison;
  profitAfterReno: number | null;
};

/**
 * Rule-based go / conditional / no-go memo for Italian flip / yield deals.
 * Deterministic — no LLM required.
 */
export function buildDealMemo(input: DealMemoInput): DealMemo {
  const {
    listing,
    offer,
    rentPerM2,
    netYield,
    cashflow,
    renoTotal,
    omi,
    profitAfterReno,
  } = input;

  let score = 50;
  const bullets: string[] = [];

  // Price vs OMI-style band
  if (omi.vsSale === "below") {
    score += 18;
    bullets.push(
      `Kuulutuse ${Math.round(omi.listingPerM2)} €/m² on allpool ${omi.band.region} vahemikku (${omi.band.saleMin}–${omi.band.saleMax} €/m²) — ostuhind tundub soodne.`,
    );
  } else if (omi.vsSale === "in-band") {
    score += 6;
    bullets.push(
      `Hind ${Math.round(omi.listingPerM2)} €/m² jääb ${omi.band.region} tavavahemikku (${omi.band.saleMin}–${omi.band.saleMax} €/m²).`,
    );
  } else {
    score -= 16;
    bullets.push(
      `Hind ${Math.round(omi.listingPerM2)} €/m² on üle ${omi.band.region} vahemiku (${omi.band.saleMin}–${omi.band.saleMax} €/m²) — vaja tugevat üüri või ARV-d.`,
    );
  }

  if (omi.discountToMidPct >= 0.15) {
    score += 8;
    bullets.push(
      `Soodustus piirkonna keskmisest ~${Math.round(omi.discountToMidPct * 100)}%.`,
    );
  } else if (omi.discountToMidPct <= -0.15) {
    score -= 8;
  }

  // Yield
  if (netYield != null) {
    if (netYield >= 0.06) {
      score += 14;
      bullets.push(
        `Netotootlus ${(netYield * 100).toFixed(1)}% on tugev (≥ 6%).`,
      );
    } else if (netYield >= 0.04) {
      score += 6;
      bullets.push(
        `Netotootlus ${(netYield * 100).toFixed(1)}% on vastuvõetav (4–6%).`,
      );
    } else if (netYield > 0) {
      score -= 6;
      bullets.push(
        `Netotootlus ${(netYield * 100).toFixed(1)}% on nõrk (< 4%) praeguse üüri eeldusega.`,
      );
    } else {
      score -= 12;
      bullets.push("Netotootlus on null või negatiivne.");
    }
  } else if (rentPerM2 <= 0) {
    score -= 4;
    bullets.push(
      "Üüri €/m² pole sisestatud — tootlust ei saa hinnata; lisa üür otsingus või käsitsi.",
    );
  }

  // Cashflow
  if (cashflow > 50) {
    score += 10;
    bullets.push(
      `Rahavoog pärast laenu on positiivne (~${Math.round(cashflow)} €/kuu).`,
    );
  } else if (cashflow >= 0) {
    score += 2;
    bullets.push("Rahavoog on napilt nullis — puhver on väike.");
  } else {
    score -= 12;
    bullets.push(
      `Negatiivne rahavoog (~${Math.round(cashflow)} €/kuu) laenuga — vaja suuremat üüri või väiksemat laenu.`,
    );
  }

  // Renovation load
  const renoRatio = offer > 0 ? renoTotal / offer : 0;
  if (listing.needsRenovation) {
    bullets.push("Kuulutus viitab renoveerimisvajadusele (da ristrutturare).");
    if (renoRatio <= 0.25) {
      score += 4;
      bullets.push(
        `Remondi eelarve on ~${Math.round(renoRatio * 100)}% pakkumisest — hallatav.`,
      );
    } else if (renoRatio <= 0.45) {
      score -= 2;
      bullets.push(
        `Remont ~${Math.round(renoRatio * 100)}% pakkumisest — tingimuslik, kontrolli materjalide eelarvet.`,
      );
    } else if (renoTotal > 0) {
      score -= 10;
      bullets.push(
        `Remont ~${Math.round(renoRatio * 100)}% pakkumisest — kõrge risk / kapitalivajadus.`,
      );
    }
  } else if (renoTotal === 0) {
    score += 2;
  }

  if (profitAfterReno != null) {
    if (profitAfterReno > 0) {
      score += 8;
      bullets.push(
        `ARV pärast remonti jätab positiivse puhvri (~${Math.round(profitAfterReno)} €).`,
      );
    } else {
      score -= 10;
      bullets.push(
        "ARV pärast remonti ei kata ostu + remonti — no-go seni, kuni ARV või kulud muutuvad.",
      );
    }
  }

  score = Math.max(0, Math.min(100, score));

  let verdict: DealVerdict;
  if (score >= 68) verdict = "go";
  else if (score >= 45) verdict = "conditional";
  else verdict = "no-go";

  const title =
    verdict === "go"
      ? "GO — tehing väärib edasist due diligence’i"
      : verdict === "conditional"
        ? "CONDITIONAL — OK tingimustega"
        : "NO-GO — praeguste eeldustega ei soovita";

  const summary =
    verdict === "go"
      ? `${listing.address}: hind ja tootlus toetavad jätkamist. Kontrolli Catasto/Conservatoria ja kinnita üür enne pakkumist.`
      : verdict === "conditional"
        ? `${listing.address}: segatud signaalid. Paranda üüri, remondi ulatust või ostuhinda enne GO-d.`
        : `${listing.address}: riskid (hind, tootlus või remont) domineerivad. Jäta vahele või muuda eeldusi oluliselt.`;

  return { verdict, score, title, summary, bullets };
}
