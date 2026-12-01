import type { DealMemo } from "./deal-memo";
import type { OmiComparison } from "./omi-bands";
import type { Listing } from "./types";

/** Human-language advisor card (Estonian). */
export type AdvisorAdvice = {
  headline: string;
  verdict_explanation: string;
  bullet_points: string[];
  actionable_tip: string;
};

export type AdviceFacts = {
  address: string;
  region: string;
  city?: string;
  priceEur: number;
  areaM2: number;
  rooms: number;
  pricePerM2: number;
  offerEur: number;
  marketSaleMin: number;
  marketSaleMax: number;
  marketRentMin: number;
  marketRentMax: number;
  vsSale: "below" | "in-band" | "above";
  discountToMidPct: number;
  rentPerM2: number;
  rentMonthly: number;
  marketRentMonthlyMin: number;
  marketRentMonthlyMax: number;
  netYieldPct: number | null;
  cashflowMonthly: number;
  renoTotalEur: number;
  valueAfterRenoEur: number | null;
  profitAfterRenoEur: number | null;
  needsRenovation: boolean;
  verdict: DealMemo["verdict"];
  score: number;
  memoBullets: string[];
};

export function buildAdviceFacts(input: {
  listing: Listing;
  offer: number;
  rentPerM2: number;
  rentMonthly: number;
  netYield: number | null;
  cashflow: number;
  renoTotal: number;
  valueAfterReno: number | null;
  profitAfterReno: number | null;
  omi: OmiComparison;
  memo: DealMemo;
}): AdviceFacts {
  const { listing, omi, memo } = input;
  const area = listing.area > 0 ? listing.area : 1;
  return {
    address: listing.address,
    region: omi.band.region,
    city: omi.band.city,
    priceEur: listing.price,
    areaM2: listing.area,
    rooms: listing.rooms,
    pricePerM2: Math.round(omi.listingPerM2),
    offerEur: Math.round(input.offer),
    marketSaleMin: omi.band.saleMin,
    marketSaleMax: omi.band.saleMax,
    marketRentMin: omi.band.rentMin,
    marketRentMax: omi.band.rentMax,
    vsSale: omi.vsSale,
    discountToMidPct: omi.discountToMidPct,
    rentPerM2: input.rentPerM2,
    rentMonthly: Math.round(input.rentMonthly),
    marketRentMonthlyMin: Math.round(omi.band.rentMin * area),
    marketRentMonthlyMax: Math.round(omi.band.rentMax * area),
    netYieldPct:
      input.netYield != null ? Math.round(input.netYield * 1000) / 10 : null,
    cashflowMonthly: Math.round(input.cashflow),
    renoTotalEur: Math.round(input.renoTotal),
    valueAfterRenoEur:
      input.valueAfterReno != null ? Math.round(input.valueAfterReno) : null,
    profitAfterRenoEur:
      input.profitAfterReno != null ? Math.round(input.profitAfterReno) : null,
    needsRenovation: Boolean(listing.needsRenovation),
    verdict: memo.verdict,
    score: memo.score,
    memoBullets: memo.bullets,
  };
}

export const ADVISOR_SYSTEM_PROMPT = `Oled Eesti kinnisvaranõustaja, kes aitab osta kinnisvara Itaalias.
Selgita saadud JSON-andmete põhjal tehingu tasuvust lihtsas eesti keeles.
Väldi žargooni (ARV, OMI, NOI, p10-p90) või seleta need kohe sulgudes.
Kirjuta kõik numbrid lahti rahalise mõjuna (nt üür €/m² asemel kuuüür eurodes).
Ära leiuta uusi numbreid — kasuta ainult antud fakte.
Tagasta AINULT JSON (ilma markdownita):
{
  "headline": "Lühike kokkuvõttev pealkiri (max 10 sõna)",
  "verdict_explanation": "2-lauseline selgitus, miks tehing tasub või ei tasu ära",
  "bullet_points": ["3-4 lihtsat punkti hinna, üüri, rahavoo ja remondi kohta"],
  "actionable_tip": "Üks konkreetne soovitus enne pakkumise tegemist"
}`;

function euro(n: number): string {
  return `${Math.round(n).toLocaleString("et-EE")} €`;
}

/**
 * Deterministic Estonian advice when no LLM key is configured.
 * Same shape as the LLM response — preview always works offline.
 */
export function buildFallbackAdvice(facts: AdviceFacts): AdvisorAdvice {
  const place = facts.city ?? facts.region;
  const priceOk =
    facts.vsSale === "below"
      ? `ostuhind ${euro(facts.priceEur)} tundub ${place} jaoks soodne`
      : facts.vsSale === "above"
        ? `ostuhind ${euro(facts.priceEur)} on ${place} tavahinnast kõrgem`
        : `ostuhind ${euro(facts.priceEur)} jääb ${place} tavavahemikku`;

  const flipBad =
    facts.profitAfterRenoEur != null && facts.profitAfterRenoEur < 0;
  const rentOptimistic =
    facts.rentMonthly > facts.marketRentMonthlyMax * 1.15;

  let headline: string;
  if (flipBad && facts.needsRenovation) {
    headline = "Osta võib, suur remont ei tasu ära";
  } else if (facts.verdict === "go") {
    headline = "Tehing väärib edasist uurimist";
  } else if (facts.verdict === "no-go") {
    headline = "Praegu tehingut ei soovita";
  } else {
    headline = "Tingimuslik — numbrid on segased";
  }

  const verdict_explanation = flipBad
    ? `${priceOk.charAt(0).toUpperCase() + priceOk.slice(1)}, aga remont (~${euro(facts.renoTotalEur)}) koos ostuga läheks kallimaks kui pärast remonti müües realistlikult saaks${facts.valueAfterRenoEur != null ? ` (~${euro(facts.valueAfterRenoEur)})` : ""}. ${rentOptimistic ? `Üüriga võib kuus midagi kätte jääda ainult siis, kui üür on päriselt lähedal ${euro(facts.rentMonthly)}-le, mitte ametlikule ${euro(facts.marketRentMonthlyMin)}–${euro(facts.marketRentMonthlyMax)} vahemikule.` : `Üüri eeldusel ${euro(facts.rentMonthly)} kuus jääks pärast laenu kätte umbes ${euro(facts.cashflowMonthly)} kuus.`}`
    : facts.verdict === "go"
      ? `${priceOk.charAt(0).toUpperCase() + priceOk.slice(1)} ja tootlus toetab jätkamist. Peamine risk on kinnitada üür, kataster ja remondi tegelik maksumus enne pakkumist.`
      : facts.verdict === "no-go"
        ? `${priceOk.charAt(0).toUpperCase() + priceOk.slice(1)}, aga riskid (hind, üür või remont) domineerivad. Jäta vahele või muuda eeldusi oluliselt enne pakkumist.`
        : `${priceOk.charAt(0).toUpperCase() + priceOk.slice(1)}, aga signaalid on segased. Paranda üüri, remondi ulatust või ostuhinda enne kindlat otsust.`;

  const bullets: string[] = [
    `Kuulutus ${euro(facts.priceEur)} (${facts.areaM2} m²) — mõistlik pakkumine umbes ${euro(facts.offerEur)}. Turuvahemik ${place}s umbes ${facts.marketSaleMin}–${facts.marketSaleMax} €/m².`,
    `Kasutatud üür ${euro(facts.rentMonthly)} kuus; ametlik vahemik umbes ${euro(facts.marketRentMonthlyMin)}–${euro(facts.marketRentMonthlyMax)} kuus.`,
  ];

  if (facts.netYieldPct != null) {
    bullets.push(
      `Pärast tüüpilisi kulusid jääks tootlus paberil umbes ${facts.netYieldPct}% aastas; pärast laenu rahavoog umbes ${euro(facts.cashflowMonthly)} kuus.`,
    );
  }

  if (facts.renoTotalEur > 0) {
    if (flipBad && facts.profitAfterRenoEur != null) {
      bullets.push(
        `Remont ~${euro(facts.renoTotalEur)} — edasimüügil jääks umbes ${euro(Math.abs(facts.profitAfterRenoEur))} miinusesse.`,
      );
    } else if (facts.profitAfterRenoEur != null && facts.profitAfterRenoEur > 0) {
      bullets.push(
        `Remont ~${euro(facts.renoTotalEur)}; pärast remonti jääks puhvrit umbes ${euro(facts.profitAfterRenoEur)}.`,
      );
    } else {
      bullets.push(`Arvestatud remondi eelarve umbes ${euro(facts.renoTotalEur)}.`);
    }
  }

  return {
    headline,
    verdict_explanation,
    bullet_points: bullets.slice(0, 4),
    actionable_tip: flipBad
      ? "Enne pakkumist küsi 2–3 kohalikku remondipakkumist ja kontrolli, mis üüri sarnased korterid samas linnas päriselt saavad."
      : "Enne pakkumist kontrolli katastrit (Catasto), kinnistusraamatut (Conservatoria) ja kinnita üür kohalike kuulutustega.",
  };
}

export function parseAdvisorAdvice(raw: string): AdvisorAdvice | null {
  const trimmed = raw.trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const obj = JSON.parse(trimmed.slice(start, end + 1)) as Partial<AdvisorAdvice>;
    if (
      typeof obj.headline !== "string" ||
      typeof obj.verdict_explanation !== "string" ||
      !Array.isArray(obj.bullet_points) ||
      typeof obj.actionable_tip !== "string"
    ) {
      return null;
    }
    const bullets = obj.bullet_points
      .filter((b): b is string => typeof b === "string" && b.trim().length > 0)
      .slice(0, 4);
    if (bullets.length < 2) return null;
    return {
      headline: obj.headline.trim().slice(0, 120),
      verdict_explanation: obj.verdict_explanation.trim().slice(0, 800),
      bullet_points: bullets,
      actionable_tip: obj.actionable_tip.trim().slice(0, 400),
    };
  } catch {
    return null;
  }
}
