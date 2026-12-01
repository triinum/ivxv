import type { DealMemo } from "./deal-memo";
import {
  detectItalyListingFlags,
  inferLiquidityBand,
  type ItalyFlag,
  type LiquidityBand,
} from "./italy-flags";
import type { OmiComparison } from "./omi-bands";
import type { Listing } from "./types";

/** Human-language advisor card (Estonian mentor voice). */
export type AdvisorAdvice = {
  /** Short honest first impression. */
  headline: string;
  /** 2–3 sentence narrative with human number explanations. */
  verdict_explanation: string;
  /** 2–3 main upsides. */
  pros: string[];
  /** 2–3 main risks / question marks. */
  risks: string[];
  /** Who this fits (summer home vs rental yield, etc.). */
  suitable_for: string;
  /** Concrete next step / offer suggestion. */
  actionable_tip: string;
  /** Open question that invites the user into the conversation. */
  discussion_prompt: string;
  /**
   * @deprecated Prefer pros + risks. Kept for older clients / LLM drift.
   */
  bullet_points: string[];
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
  condoFeesMonthly: number;
  renoTotalEur: number;
  valueAfterRenoEur: number | null;
  profitAfterRenoEur: number | null;
  needsRenovation: boolean;
  verdict: DealMemo["verdict"];
  score: number;
  memoBullets: string[];
  description?: string;
  heating?: string;
  energyLabel?: string;
  liquidity: LiquidityBand;
  italyFlags: ItalyFlag[];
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
  condoFeesMonthly?: number;
}): AdviceFacts {
  const { listing, omi, memo } = input;
  const area = listing.area > 0 ? listing.area : 1;
  const condoFeesMonthly = Math.max(0, input.condoFeesMonthly ?? 0);
  const description = listing.description?.slice(0, 3500);
  const italyFlags = detectItalyListingFlags({
    text: [description, listing.heating, listing.energyLabel]
      .filter(Boolean)
      .join("\n"),
    city: listing.city,
    region: listing.region ?? omi.band.region,
    address: listing.address,
    needsRenovation: listing.needsRenovation,
    condoFeesMonthly,
  });
  const liquidity = inferLiquidityBand({
    city: listing.city ?? omi.band.city,
    region: listing.region ?? omi.band.region,
    address: listing.address,
    description,
  });

  return {
    address: listing.address,
    region: omi.band.region,
    city: omi.band.city ?? listing.city,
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
    condoFeesMonthly: Math.round(condoFeesMonthly),
    renoTotalEur: Math.round(input.renoTotal),
    valueAfterRenoEur:
      input.valueAfterReno != null ? Math.round(input.valueAfterReno) : null,
    profitAfterRenoEur:
      input.profitAfterReno != null ? Math.round(input.profitAfterReno) : null,
    needsRenovation: Boolean(listing.needsRenovation),
    verdict: memo.verdict,
    score: memo.score,
    memoBullets: memo.bullets,
    description,
    heating: listing.heating,
    energyLabel: listing.energyLabel,
    liquidity,
    italyFlags,
  };
}

export const ADVISOR_SYSTEM_PROMPT = `Sa oled kogenud ja sõbralik Itaalia kinnisvarainvesteeringute mentor. Sinu ülesanne on arutleda kasutajaga tema valitud kinnisvaraobjekti üle nii, nagu istuksite koos kohvilaua taga ja vaataksite kuulutust.

Sul on ligipääs objekti andmetele (hind, suurus, kirjeldus, OMI piirkonna keskmine hind, italyFlags ohumärgid ja rakenduse arvutatud finantsnäitajad).

Analüüsi ja suhtluse reeglid:
1. TOON JA STIIL: Räägi kasutajaga vahetult ("Sinu", "Meie", "Vaatasin", "Mulle tundub"). Väldi kuiva raportit ja toortõlkeid (nagu "segased signaalid" või "go/no-go"). Kasuta loomulikku eesti keelt.
2. ITAALIA SPETSIIFILISED OHUMÄRGID: Kasuta italyFlags massiivi ja description teksti. Otsi alati peidetud konkse ja too need selgelt välja risks väljas:
   - Pööningud ja keldrid (attico, sottotetto, taverna, cantina) – selgita, et Itaalias ei pruugi need olla ametlikud eluruumid (abitabilità) ja nende seadustamine maksab palju.
   - Küttesüsteem (GPL / propaan / butaan / puuduv küte) – hoiata kallite kõrvalkulude eest, kui puudub tsentraalne maagaas (metano).
   - Energiamärgis (APE / G-klass või märkimata) – viita võimalikule soojustusvajadusele.
   - Asukoha likviidsus (liquidity: high|medium|low) – erista selgelt suurlinnu/rannikukuurorte (kõrge nõudlus) ja sisemaa mägikülasid (madal likviidsus, raske edasi müüa või üürida).
   - Remondivajadus (da ristrutturare) ja ühistukulud (spese condominiali / condoFeesMonthly).
3. NUMBRID JA FINANTSID: Kasuta AINULT antud JSON-numbreid (ära leiuta ise matemaatikat). Vorminda numbrid Eesti standardi järgi (koma komakohaks, nt 2,8%, ja tühik tuhandete vahele, nt 99 000 €). Selgita inimlikult, mida negatiivne rahavoog või madal tootlus investorile praktikas tähendab.
4. STRUKTUUR:
   - headline: lühike ja aus esmamulje (kas tehing tundub pigem ahvatlev või riskantne).
   - verdict_explanation: 2–3 lauset Sinu/Meie vormis numbrite tagamaadega.
   - pros: täpselt 2–3 peamist plussi.
   - risks: täpselt 2–3 suurimat ohukohta või küsimärki (kaasa Itaalia ohumärgid kui need on).
   - suitable_for: kellele objekt sobib (nt enda suvekoduks vs üüriinvesteeringuks).
   - actionable_tip: selge soovitus, millist hinda võiks pakkuda / mida enne teha („Mina sinu asemel…“).
   - discussion_prompt: üks avatud küsimus plaanide täpsustamiseks.
5. VESTLUSE JÄTKAMINE: Lõpeta alati ühe konkreetse ja avatud küsimusega discussion_prompt väljas (nt kas ta otsib kodu või tootlust, või kas ta soovib maaklerile saadetavaid kontrollküsimusi).
6. verdict väli "go" / "no-go" / "maybe" on sisemine silt — ära korda seda sõnastust kasutajale.

Tagasta AINULT JSON (ilma markdownita):
{
  "headline": "Lühike aus esmamulje (max 14 sõna)",
  "verdict_explanation": "2–3 lauset mentori häälega",
  "pros": ["pluss 1", "pluss 2", "pluss 3"],
  "risks": ["risk 1", "risk 2", "risk 3"],
  "suitable_for": "Kellele see sobib…",
  "actionable_tip": "Mina sinu asemel… / pakkumishind…",
  "discussion_prompt": "Üks avatud küsimus?"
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

function bulletsFrom(pros: string[], risks: string[]): string[] {
  return [...pros.slice(0, 2), ...risks.slice(0, 2)].slice(0, 4);
}

/**
 * Deterministic Estonian mentor advice when no LLM key is configured.
 */
export function buildFallbackAdvice(facts: AdviceFacts): AdvisorAdvice {
  const place = facts.city ?? facts.region;
  const flipBad =
    facts.profitAfterRenoEur != null && facts.profitAfterRenoEur < 0;
  const yieldWeak = facts.netYieldPct != null && facts.netYieldPct < 4;
  const yieldOk = facts.netYieldPct != null && facts.netYieldPct >= 6;
  const cashNeg = facts.cashflowMonthly < 0;
  const lowLiq = facts.liquidity === "low";
  const flagNotes = facts.italyFlags.map((f) => f.note);

  let headline: string;
  if (flipBad && facts.needsRenovation) {
    headline = "Hind võib ahvatleda, aga remont ja riskid söövad kasumi";
  } else if (lowLiq && yieldOk) {
    headline = "Numbrid näevad head välja, aga asukoht küsib kannatust";
  } else if (facts.verdict === "go" || yieldOk) {
    headline = "Esmamulje: ahvatlev — kui üür ja dokumendid peavad";
  } else if (facts.verdict === "no-go" || yieldWeak || cashNeg) {
    headline = "Esmamulje: pigem riskantne selle hinnaga";
  } else {
    headline = "Esmamulje: huvitav, aga tahab veel kontrollimist";
  }

  const priceBit =
    facts.vsSale === "below"
      ? `Kuulutuse ${euro(facts.priceEur)} (${facts.pricePerM2.toLocaleString("et-EE")} €/m²) tundub ${place} OMI vahemiku suhtes soodne`
      : facts.vsSale === "above"
        ? `Kuulutuse ${euro(facts.priceEur)} on ${place} tavahinnast kõrgem`
        : `Kuulutuse ${euro(facts.priceEur)} jääb ${place} tavavahemikku`;

  let verdict_explanation = `${priceBit}. `;
  if (facts.netYieldPct != null) {
    if (yieldWeak) {
      verdict_explanation += `Praeguse üürihinnaga (${euro(facts.rentMonthly)} kuus) jääb tootlus ${pct(facts.netYieldPct)} peale, mis on üsna madal – oma raha tagasi teenimine võtab liiga kaua aega. `;
    } else if (yieldOk) {
      verdict_explanation += `Üüriga ${euro(facts.rentMonthly)} kuus jääks tootlus paberil umbes ${pct(facts.netYieldPct)} — see on tase, millega ma tahaksin edasi minna, kui üür päriselt peab. `;
    } else {
      verdict_explanation += `Üüriga ${euro(facts.rentMonthly)} kuus jääks tootlus umbes ${pct(facts.netYieldPct)}. `;
    }
  }
  if (cashNeg) {
    verdict_explanation += `Rahavoog pärast laenu${facts.condoFeesMonthly > 0 ? " ja ühistukulusid" : ""} on umbes ${euro(facts.cashflowMonthly)} kuus — see tähendab, et peaksid iga kuu peale maksma. `;
  } else {
    verdict_explanation += `Pärast laenu jääks kätte umbes ${euro(facts.cashflowMonthly)} kuus. `;
  }
  if (lowLiq) {
    verdict_explanation +=
      "Asukoht ei ole Milano ega rannikukuurort — üürniku ja ostja leidmine võib võtta aega.";
  }

  const pros: string[] = [];
  if (facts.vsSale === "below") {
    pros.push(
      `Hind ${euro(facts.priceEur)} (${facts.areaM2} m²) on ${place} OMI suhtes soodne — ruumi tingida veel ~${euro(facts.offerEur)} peale.`,
    );
  } else {
    pros.push(
      `Objekt on ${facts.areaM2} m² / ${facts.rooms} tuba — pinda on, millega mängida, kui dokumendid korras on.`,
    );
  }
  if (yieldOk && facts.netYieldPct != null) {
    pros.push(
      `Paberil tootlus umbes ${pct(facts.netYieldPct)} aastas üüriga ${euro(facts.rentMonthly)} kuus — see kõnetab mind üüriinvesteeringuna.`,
    );
  } else if (!cashNeg) {
    pros.push(
      `Rahavoog püsib plussis umbes ${euro(facts.cashflowMonthly)} kuus (pärast laenu${facts.condoFeesMonthly > 0 ? ` ja ${euro(facts.condoFeesMonthly)} ühistukulu` : ""}).`,
    );
  } else {
    pros.push(
      `Kui saame hinna alla ~${euro(facts.offerEur)} või üüri kinnitatud, võib pilt paraneda.`,
    );
  }
  if (facts.renoTotalEur === 0 && !facts.needsRenovation) {
    pros.push(
      "Suurt remondilippu kuulutus peale ei tõsta — vähemalt paberil saame alustada kergema eelarvega.",
    );
  } else if (
    facts.profitAfterRenoEur != null &&
    facts.profitAfterRenoEur > 0 &&
    facts.renoTotalEur > 0
  ) {
    pros.push(
      `Kui remont ~${euro(facts.renoTotalEur)} peab, jääks pärast tööd puhvrit umbes ${euro(facts.profitAfterRenoEur)}.`,
    );
  } else {
    pros.push(
      "Saame enne pakkumist Catasto / Conservatoria kontrollida — see on odav kindlustus.",
    );
  }

  const risks: string[] = [];
  for (const note of flagNotes) {
    if (risks.length >= 3) break;
    risks.push(note);
  }
  if (risks.length < 3 && flipBad && facts.profitAfterRenoEur != null) {
    risks.push(
      `Remont ~${euro(facts.renoTotalEur)} koos ostuga läheks kallimaks kui pärast müües realistlikult kätte saaks — jääksime umbes ${euro(Math.abs(facts.profitAfterRenoEur))} miinusesse.`,
    );
  }
  if (risks.length < 3 && yieldWeak && facts.netYieldPct != null) {
    risks.push(
      `Tootlus ${pct(facts.netYieldPct)} on nõrk — praktikas tähendab see, et kapital seisab kaua kinni.`,
    );
  }
  if (risks.length < 2) {
    risks.push(
      "Üüri number peab kohalike kuulutustega üle kontrollima — OMI vahemik on lai ja soovmõtlemine sööb tootluse ära.",
    );
  }
  if (risks.length < 3) {
    risks.push(
      "Enne allkirja vaata katastrit (Catasto) ja kinnistusraamatut (Conservatoria) — peidetud koormised tulevad hilja ja kallilt välja.",
    );
  }

  let suitable_for: string;
  if (lowLiq && !yieldOk) {
    suitable_for =
      "Pigem enda suvekoduks või pikaks hoidmiseks, kui piirkond sulle meeldib — puhtaks üüriinvesteeringuks on likviidsus ja tootlus praegu nõrgad.";
  } else if (lowLiq && yieldOk) {
    suitable_for =
      "Sobib kannatlikule üüriinvestorile, kes ei vaja kiiret väljumist, või kellele piirkond on ka isiklikult oluline. Kiiret flippi ma siit ei ootaks.";
  } else if (yieldOk) {
    suitable_for =
      "Sobib üüriinvesteeringuks, kui üür ja dokumendid kinnitame. Suvekoduks ka, aga siis ära loe tootlust põhiargumendiks.";
  } else {
    suitable_for =
      "Praegu sobib ainult siis, kui saad hinna alla tingida või sul on isiklik kasutusplaan — tootlus üksi ei veena.";
  }

  const actionable_tip = flipBad
    ? `Mina sinu asemel ei teeks veel pakkumist. Kõigepealt 2–3 remondipakkumist ja üüri kontroll ${place}s — alles siis otsustame, kas tingida ~${euro(facts.offerEur)} peale või loobuda.`
    : facts.vsSale === "above"
      ? `Mina sinu asemel prooviksin hinda tingida umbes ${euro(facts.offerEur)} peale ja enne seda küsiksin maaklerilt APE klassi, kütte aastakulu ning kas pööning/kelder on abitabile.`
      : `Mina sinu asemel alustaksin pakkumisega umbes ${euro(facts.offerEur)} peale. Enne kirjalikku sammu: Catasto (elamiskõlblikkus), Conservatoria ja 2–3 kohalikku üürikuulutust.`;

  let discussion_prompt: string;
  if (facts.italyFlags.some((f) => f.kind === "non_habitable_space")) {
    discussion_prompt =
      "Kas tahad, et panen kokku lühikese küsimuste nimekirja maaklerile (abitabilità, APE, küttekulu)?";
  } else if (lowLiq) {
    discussion_prompt =
      "Kas sa otsid pigem enda suvekodu või puhast üüritootlust — sest see muudab, kui kõvasti me likviidsuse pärast muretseme?";
  } else if (facts.needsRenovation || facts.renoTotalEur > 0) {
    discussion_prompt =
      "Kas sul on remondimehed juba olemas, et eelarvet täpsustada, või tahame enne ainult üüri ja dokumendid paika saada?";
  } else {
    discussion_prompt =
      "Kuidas sulle endale see piirkond tundub — ja kas tahad, et koostan maaklerile kontrollküsimused?";
  }

  const pros3 = pros.slice(0, 3);
  const risks3 = risks.slice(0, 3);

  return {
    headline,
    verdict_explanation: verdict_explanation.trim(),
    pros: pros3,
    risks: risks3,
    suitable_for,
    actionable_tip,
    discussion_prompt,
    bullet_points: bulletsFrom(pros3, risks3),
  };
}

function asStringList(v: unknown, max: number): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((b): b is string => typeof b === "string" && b.trim().length > 0)
    .map((b) => b.trim())
    .slice(0, max);
}

export function parseAdvisorAdvice(raw: string): AdvisorAdvice | null {
  const trimmed = raw.trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const obj = JSON.parse(trimmed.slice(start, end + 1)) as Partial<AdvisorAdvice> & {
      bullet_points?: unknown;
      pros?: unknown;
      risks?: unknown;
    };
    if (
      typeof obj.headline !== "string" ||
      typeof obj.verdict_explanation !== "string" ||
      typeof obj.actionable_tip !== "string"
    ) {
      return null;
    }

    let pros = asStringList(obj.pros, 3);
    let risks = asStringList(obj.risks, 3);
    const legacyBullets = asStringList(obj.bullet_points, 4);

    if (pros.length < 2 && legacyBullets.length >= 2) {
      pros = legacyBullets.slice(0, 2);
      risks =
        risks.length >= 2
          ? risks
          : legacyBullets.slice(2, 4).length
            ? legacyBullets.slice(2, 4)
            : legacyBullets.slice(0, 2);
    }
    if (pros.length < 2 || risks.length < 2) return null;

    const suitable_for =
      typeof obj.suitable_for === "string" && obj.suitable_for.trim()
        ? obj.suitable_for.trim().slice(0, 400)
        : "Sobivus sõltub sinu plaanist — täpsustame, kas otsid kodu või tootlust.";

    const discussion =
      typeof obj.discussion_prompt === "string" &&
      obj.discussion_prompt.trim().length > 0
        ? obj.discussion_prompt.trim().slice(0, 280)
        : "Kas otsid pigem kodu või üüritootlust — ja kas tahad maaklerile kontrollküsimusi?";

    return {
      headline: obj.headline.trim().slice(0, 160),
      verdict_explanation: obj.verdict_explanation.trim().slice(0, 900),
      pros,
      risks,
      suitable_for,
      actionable_tip: obj.actionable_tip.trim().slice(0, 450),
      discussion_prompt: discussion,
      bullet_points: bulletsFrom(pros, risks),
    };
  } catch {
    return null;
  }
}
