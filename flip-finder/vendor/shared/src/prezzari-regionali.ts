/**
 * Piirkondlikud ehitushinnakirjad (Prezzari Regionali / Prezzario Regionale
 * delle Opere Pubbliche). Igal Itaalia regioonil on ametlik tööde ja
 * materjalide piirhindade andmebaas; arhitektid ja ehitajad kasutavad seda
 * eelarvetes ning riiklikes remonditoetustes (nt Bonus Ristrutturazioni).
 *
 * Flip Finder ei laadi terveid PDF/XML prezzariofaile — kasutame piirkondlikku
 * kulukoefitsienti + linke ametlikele allikatele.
 */

export const ANCE_PREZZARI_HUB = "https://ance.it/prezzari-regionali/";

export const BONUS_RISTRUTTURAZIONI_INFO =
  "https://www.agenziaentrate.gov.it/portale/web/guest/schede/agevolazioni/detrazione-recupero-ediliz/scheda-info-detrazione-recupero-ediliz";

export type RegionalPrezzario = {
  region: string;
  /** Relative to Italy baseline (1.0 ≈ national mid DIY/full-reno template). */
  costIndex: number;
  /** Indicative full residential renovation €/m² (materials + labour), scaled. */
  fullRenoPerM2: number;
  /** Indicative DIY materials-only €/m² at template density. */
  materialsPerM2: number;
  /** Official or best regional portal for the prezzario. */
  portalUrl: string;
  yearHint: string;
  note: string;
};

/** National baseline used before regional scaling (matches prior Flip Finder default). */
export const ITALY_FULL_RENO_BASE_PER_M2 = 900;
/** DIY materials template total at 70 m² ≈ 18300 → ~261 €/m². */
export const ITALY_MATERIALS_BASE_PER_M2 = 261;

const FALLBACK_PORTAL = ANCE_PREZZARI_HUB;

/**
 * Cost indices: North / tourist coasts higher, inland South lower.
 * Approximate working factors for investor screening — always verify against
 * the current regional Prezzario PDF/XML.
 */
const REGION_INDEX: Record<string, { index: number; portalUrl: string; yearHint: string }> = {
  Abruzzo: {
    index: 0.88,
    portalUrl: "https://www.regione.abruzzo.it/",
    yearHint: "2026",
  },
  Molise: { index: 0.85, portalUrl: FALLBACK_PORTAL, yearHint: "2026" },
  Calabria: { index: 0.85, portalUrl: FALLBACK_PORTAL, yearHint: "2024" },
  Sicilia: { index: 0.9, portalUrl: FALLBACK_PORTAL, yearHint: "2025–2026" },
  Sardegna: {
    index: 0.95,
    portalUrl:
      "https://www.regione.sardegna.it/atti-bandi-e-archivi/atti-amministrativi/prezzari-e-tariffari/prezzario-dei-lavori-pubblici",
    yearHint: "2026",
  },
  Puglia: { index: 0.9, portalUrl: FALLBACK_PORTAL, yearHint: "2026" },
  Basilicata: { index: 0.85, portalUrl: FALLBACK_PORTAL, yearHint: "2026" },
  Campania: { index: 0.95, portalUrl: FALLBACK_PORTAL, yearHint: "2026" },
  Lazio: { index: 1.12, portalUrl: FALLBACK_PORTAL, yearHint: "2023" },
  Toscana: { index: 1.1, portalUrl: FALLBACK_PORTAL, yearHint: "2026" },
  Umbria: { index: 0.98, portalUrl: FALLBACK_PORTAL, yearHint: "2025" },
  Marche: { index: 0.98, portalUrl: FALLBACK_PORTAL, yearHint: "2026" },
  "Emilia-Romagna": {
    index: 1.08,
    portalUrl:
      "https://territorio.regione.emilia-romagna.it/osservatorio/elenco_regionale_prezzi",
    yearHint: "2026",
  },
  Liguria: { index: 1.12, portalUrl: FALLBACK_PORTAL, yearHint: "2026" },
  Lombardia: {
    index: 1.15,
    portalUrl: "https://www.prezzario.regione.lombardia.it/",
    yearHint: "2026",
  },
  Piemonte: { index: 1.05, portalUrl: FALLBACK_PORTAL, yearHint: "2026" },
  Veneto: {
    index: 1.08,
    portalUrl: "https://www.regione.veneto.it/web/lavori-pubblici/prezzario-regionale",
    yearHint: "2026",
  },
  "Friuli-Venezia Giulia": {
    index: 1.05,
    portalUrl: FALLBACK_PORTAL,
    yearHint: "2026",
  },
  "Trentino-Alto Adige": {
    index: 1.18,
    portalUrl: FALLBACK_PORTAL,
    yearHint: "2026",
  },
  "Valle d'Aosta": { index: 1.18, portalUrl: FALLBACK_PORTAL, yearHint: "2026" },
};

function roundMoney(n: number): number {
  return Math.round(n / 10) * 10;
}

export function prezzarioForRegion(region?: string | null): RegionalPrezzario {
  const name = region && REGION_INDEX[region] ? region : "Italia";
  const raw = REGION_INDEX[name] ?? {
    index: 1,
    portalUrl: FALLBACK_PORTAL,
    yearHint: "kehtiv",
  };
  const full = roundMoney(ITALY_FULL_RENO_BASE_PER_M2 * raw.index);
  const mats = roundMoney(ITALY_MATERIALS_BASE_PER_M2 * raw.index);
  return {
    region: name === "Italia" ? "Italia" : name,
    costIndex: raw.index,
    fullRenoPerM2: full,
    materialsPerM2: mats,
    portalUrl: raw.portalUrl,
    yearHint: raw.yearHint,
    note:
      name === "Italia"
        ? "Kasutatud Itaalia keskmist ehituskulu. Täpsusta regioon — igal maakonnal on oma Prezzario Regionale delle Opere Pubbliche."
        : `${name} piirkondlik hinnakiri (Prezzario Regionale, ${raw.yearHint}): kulukoefitsient ×${raw.index.toLocaleString("et-EE", { maximumFractionDigits: 2 })} vs Itaalia baas. Kasutatakse eelarve skaleerimiseks; ametlikud ühikuhinnad vaata prezzariost. Sobib ka Bonus Ristrutturazioni suurusjärgu kontrolliks.`,
  };
}

export function capitalRenoPerM2ForRegion(region?: string | null): number {
  return prezzarioForRegion(region).fullRenoPerM2;
}

export function materialScaleForRegion(region?: string | null): number {
  return prezzarioForRegion(region).costIndex;
}
