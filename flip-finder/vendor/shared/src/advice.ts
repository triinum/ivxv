import type { DealMemo } from "./deal-memo";
import type { OmiComparison } from "./omi-bands";
import type { Listing } from "./types";

/** Human-language advisor card (Estonian mentor voice). */
export type AdvisorAdvice = {
  headline: string;
  verdict_explanation: string;
  bullet_points: string[];
  actionable_tip: string;
  /** Open question that invites the user into the conversation. */
  discussion_prompt: string;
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

export const ADVISOR_SYSTEM_PROMPT = `Sa oled kogenud ja sõbralik kinnisvarainvestorist mentor. Sinu eesmärk on arutleda kasutajaga läbi tema leitud kinnisvaraobjektid nii, nagu istuksite koos kohvilaua taga ja vaataksite kuulutust.

Suhtlusstiil ja reeglid:
1. Ära esita kuivi raporteid ega loetle lihtsalt fakte. Räägi kasutajaga ("Sinu", "Meie", "Vaatasin", "Mulle tundub").
2. Selgita numbrite tagamaid inimlikult. Selle asemel, et öelda "Netotootlus 2.8% on nõrk", ütle näiteks: "Praeguse üürihinnaga jääb tootlus 2,8% peale, mis on üsna madal – see tähendab, et oma raha tagasi teenimine võtab liiga kaua aega."
3. Anna tegevusjuhiseid soovitustena: "Mina sinu asemel prooviksin hinda tingida umbes 260 000 € peale" või "Enne kui pakkumise teed, viska kindlasti pilk peale ka katastriandmetele."
4. Kasuta loomulikku ja ladusat eesti keelt. Väldi toortõlkeid (nagu "segased signaalid" või "go/no-go").
5. Vorminda numbrid Eesti moodi (koma komakohaks, nt 2,8%, ja tühik tuhandete vahele, nt 60 560 €).
6. Lõpeta oma mõttekäik alati avatud küsimuse või arutelupunktiga discussion_prompt väljas (nt "Kuidas sulle endale see piirkond tundub?" või "Kas sul on remondimehed juba olemas, et eelarvet täpsustada?").

Andmete reeglid:
- Ära leiuta uusi numbreid — kasuta ainult antud JSON-fakte.
- Väldi žargooni (ARV, OMI, NOI) või seleta need kohe sulgudes ühe lihtsa lausega.
- Kirjuta üür rahalise mõjuna (€/kuus), mitte ainult €/m².
- verdict väli "go" / "no-go" / "maybe" on sisemine silt: ära korda seda sõnastust kasutajale; ütle oma sõnadega, kas jätkaksid, jätaksid vahele või tingiksid.

Tagasta AINULT JSON (ilma markdownita):
{
  "headline": "Lühike soe pealkiri (max 12 sõna), nagu mentor ütleks peale kuulutuse vaatamist",
  "verdict_explanation": "2–3 lauset Sinu/Meie vormis: miks see tehing sind kõnetab või miks mitte, koos numbrite inimliku seletusega",
  "bullet_points": ["3–4 vestluslikku punkti hinna, üüri, rahavoo ja remondi kohta"],
  "actionable_tip": "Üks konkreetne soovitus („Mina sinu asemel…“ / „Enne pakkumist…“)",
  "discussion_prompt": "Üks avatud küsimus, mis kutsub kasutajat kaasa mõtlema"
}`;

function euro(n: number): string {
  return `${Math.round(n).toLocaleString("et-EE")} €`;
}

function pct(n: number): string {
  return `${n.toLocaleString("et-EE", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 1,
    maximumFractionDigits: 1,
  })}%`;
}

/**
 * Deterministic Estonian mentor advice when no LLM key is configured.
 * Same shape as the LLM response — preview always works offline.
 */
export function buildFallbackAdvice(facts: AdviceFacts): AdvisorAdvice {
  const place = facts.city ?? facts.region;
  const priceLine =
    facts.vsSale === "below"
      ? `Kuulutuse hind ${euro(facts.priceEur)} tundub ${place} jaoks päris soodne`
      : facts.vsSale === "above"
        ? `Kuulutuse hind ${euro(facts.priceEur)} on ${place} tavahinnast kõrgem`
        : `Kuulutuse hind ${euro(facts.priceEur)} jääb ${place} tavavahemikku`;

  const flipBad =
    facts.profitAfterRenoEur != null && facts.profitAfterRenoEur < 0;
  const rentOptimistic =
    facts.rentMonthly > facts.marketRentMonthlyMax * 1.15;
  const yieldWeak =
    facts.netYieldPct != null && facts.netYieldPct < 4;
  const yieldOk =
    facts.netYieldPct != null && facts.netYieldPct >= 6;

  let headline: string;
  if (flipBad && facts.needsRenovation) {
    headline = "Ostuhind võib sobida, aga suur remont sööb kasumi ära";
  } else if (facts.verdict === "go" || yieldOk) {
    headline = "See objekt väärib meie laua peal edasi vaatamist";
  } else if (facts.verdict === "no-go" || yieldWeak) {
    headline = "Praegu jätaksin selle kuulutuse rahulikult kõrvale";
  } else {
    headline = "Numbrid ei anna veel selget jah- või ei-vastust";
  }

  let verdict_explanation: string;
  if (flipBad) {
    verdict_explanation = `Vaatasin su kuulutust: ${priceLine.toLowerCase()}, aga kui paneme juurde remondi (~${euro(facts.renoTotalEur)}), läheks kogukulu kõrgemaks kui pärast remonti müües realistlikult kätte saaks${facts.valueAfterRenoEur != null ? ` (~${euro(facts.valueAfterRenoEur)})` : ""}. See tähendab, et töö ja närvikulu eest ei jääks peaaegu midagi järele.`;
    if (rentOptimistic) {
      verdict_explanation += ` Üüriga saaksime midagi kätte ainult siis, kui päriselt saab ${euro(facts.rentMonthly)} kuus — ametlik vahemik on pigem ${euro(facts.marketRentMonthlyMin)}–${euro(facts.marketRentMonthlyMax)}.`;
    } else {
      verdict_explanation += ` Kui üürida ${euro(facts.rentMonthly)} kuus, jääks pärast laenu kätte umbes ${euro(facts.cashflowMonthly)} kuus.`;
    }
  } else if (facts.verdict === "go" || yieldOk) {
    verdict_explanation = `${priceLine}, ja tootlus toetab, et me ei paneks seda kohe kõrvale. Peamine risk on kinnitada üür, kataster ja remondi tegelik maksumus enne, kui me midagi kirjalikult pakume.`;
  } else if (facts.verdict === "no-go" || yieldWeak) {
    const y =
      facts.netYieldPct != null
        ? ` Praeguse üürihinnaga jääb tootlus ${pct(facts.netYieldPct)} peale, mis on üsna madal – see tähendab, et oma raha tagasi teenimine võtab liiga kaua aega.`
        : "";
    verdict_explanation = `${priceLine}, aga hind, üür või remont tõmbavad riski üles.${y} Mina sinu asemel jätaksin vahele või tingiksin hinna oluliselt alla enne, kui aega kulutada.`;
  } else {
    verdict_explanation = `${priceLine}, aga üür, remont ja ostuhind ei tõmba veel ühes suunas. Enne kindlat otsust tahaksin meil üüri või remondi eeldusi täpsustada – muidu otsustame udus.`;
  }

  const bullets: string[] = [
    `Sinu kuulutus on ${euro(facts.priceEur)} (${facts.areaM2} m²). Mina prooviksin esimese pakkumisena umbes ${euro(facts.offerEur)} peale — ${place}s liiguvad sarnased müügihinnad umbes ${facts.marketSaleMin.toLocaleString("et-EE")}–${facts.marketSaleMax.toLocaleString("et-EE")} €/m².`,
    `Arvestame üüri ${euro(facts.rentMonthly)} kuus; sarnaste korterite ametlik vahemik on umbes ${euro(facts.marketRentMonthlyMin)}–${euro(facts.marketRentMonthlyMax)}. Kui päris üür jääb alla selle, muutub ka rahavoog kohe pehmemaks.`,
  ];

  if (facts.netYieldPct != null) {
    const tone =
      facts.netYieldPct >= 6
        ? "see on juba tase, millega ma tahaksin edasi minna"
        : facts.netYieldPct >= 4
          ? "see on keskmine — peab veel tingima või üüri kinnitama"
          : "see on nõrk ja oma raha tagasiteenimine venib";
    bullets.push(
      `Pärast tüüpilisi kulusid jääks tootlus paberil umbes ${pct(facts.netYieldPct)} aastas (${tone}); pärast laenu jääks kätte umbes ${euro(facts.cashflowMonthly)} kuus.`,
    );
  }

  if (facts.renoTotalEur > 0) {
    if (flipBad && facts.profitAfterRenoEur != null) {
      bullets.push(
        `Remont ~${euro(facts.renoTotalEur)} — edasimüügil jääksime umbes ${euro(Math.abs(facts.profitAfterRenoEur))} miinusesse. See on koht, kus ma peatuksin.`,
      );
    } else if (facts.profitAfterRenoEur != null && facts.profitAfterRenoEur > 0) {
      bullets.push(
        `Remont ~${euro(facts.renoTotalEur)}; pärast tööd jääks puhvrit umbes ${euro(facts.profitAfterRenoEur)}. See on ok ainult siis, kui eelarve päriselt peab.`,
      );
    } else {
      bullets.push(
        `Arvestasin remondiks umbes ${euro(facts.renoTotalEur)} — enne pakkumist tahaksin selle kohalike meistritega üle käia.`,
      );
    }
  }

  const actionable_tip = flipBad
    ? `Mina sinu asemel ei teeks veel pakkumist. Kõigepealt küsi 2–3 kohalikku remondipakkumist ja kontrolli, mis üüri sarnased korterid ${place}s päriselt saavad — alles siis saame otsustada, kas tingida või loobuda.`
    : facts.vsSale === "above"
      ? `Mina sinu asemel prooviksin hinda tingida umbes ${euro(facts.offerEur)} peale ja enne seda vaataksin katastriandmed (Catasto) ning kinnistusraamatu (Conservatoria) üle.`
      : `Enne kui pakkumise teed, viska kindlasti pilk peale katastriandmetele (Catasto), kinnistusraamatule (Conservatoria) ja kinnita üür kohalike kuulutustega.`;

  let discussion_prompt: string;
  if (facts.needsRenovation || facts.renoTotalEur > 0) {
    discussion_prompt =
      "Kas sul on remondimehed juba olemas, et eelarvet täpsustada — või tahame kõigepealt ainult üüri ja piirkonda paika saada?";
  } else if (yieldWeak) {
    discussion_prompt =
      "Kas sa näed siin pigem pikaajalist üüri või tahaksid tingida hinna alla, et tootlus jälle mõistlikuks muutuks?";
  } else {
    discussion_prompt = `Kuidas sulle endale ${place} tundub — kas sa juba tead piirkonda või tahame koos naabruskonna üürituru üle käia?`;
  }

  return {
    headline,
    verdict_explanation,
    bullet_points: bullets.slice(0, 4),
    actionable_tip,
    discussion_prompt,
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
    const discussion =
      typeof obj.discussion_prompt === "string" &&
      obj.discussion_prompt.trim().length > 0
        ? obj.discussion_prompt.trim().slice(0, 280)
        : "Kuidas sulle endale need numbrid tunduvad — kas tahame tingida, üüri kontrollida või objekti kõrvale jätta?";
    return {
      headline: obj.headline.trim().slice(0, 140),
      verdict_explanation: obj.verdict_explanation.trim().slice(0, 900),
      bullet_points: bullets,
      actionable_tip: obj.actionable_tip.trim().slice(0, 450),
      discussion_prompt: discussion,
    };
  } catch {
    return null;
  }
}
