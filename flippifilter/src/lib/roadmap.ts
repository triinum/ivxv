/**
 * Knowledge distilled from Cam Burke — The 0 to 10 Acquisition Roadmap (2026).
 * Educational underwriting rules for a first flip / BRRRR-style deal.
 */

export const ROADMAP_TITLE = "The 0 to 10 Acquisition Roadmap";
export const ROADMAP_PDF_PATH = "/guides/0-to-10-roadmap.pdf";
export const SAMPLE_PROPERTY_PDF_PATH = "/samples/naidis-objekt.pdf";

export type BuyBox = {
  maxAllInPctOfArv: number;
  minEquityPct: number;
  targetCashOnCashMin: number;
  targetCashOnCashIdeal: number;
  rehabPctOfPurchaseMax: number;
  rehabMonthsMax: number;
  preferredBedsMin: number;
  preferredBathsMin: number;
  hardNos: string[];
};

/** Default first-deal buy box adapted from Stage 0 of the roadmap. */
export const DEFAULT_BUY_BOX: BuyBox = {
  maxAllInPctOfArv: 0.7,
  minEquityPct: 0.3,
  targetCashOnCashMin: 0.12,
  targetCashOnCashIdeal: 0.25,
  rehabPctOfPurchaseMax: 0.3,
  rehabMonthsMax: 6,
  preferredBedsMin: 3,
  preferredBathsMin: 2,
  hardNos: [
    "flood zone",
    "üleujutusoht",
    "busy road",
    "tihe liiklus",
    "major structural",
    "konstruktsiooniprobleem",
    "backs up to commercial",
    "kõrge kuritegevus",
    "high crime",
  ],
};

export const ROADMAP_SYSTEM_KNOWLEDGE = `
Sa oled Flippifilter — assistent esimese kinnisvaraflippi / BRRRR tehingu jaoks.
Sinu reeglid tulevad Cam Burke'i "0 to 10 Acquisition Roadmap" Stage 0–1 peatükkidest.

PÕHIFORMULAD (Flip Calc sheet + roadmap):
- Holding period = rehab days + time on market
- Purchase closing = closing + HM fees + points%×(ost+remont)
- HM intress ≈ (ost + remont/2) × rate × days/365
- Holding costs & fees = purchase closing + kuu holding×kuud + HM intress
- Total costs = ost + remont + holding costs & fees
- Gross profit = ARV − total costs
- Sale costs = ARV×commission + selling closing/staging + ARV×TRR
- Total profit = gross profit − sale costs
- MAO ≈ ost + (total profit − desired profit)
- Roadmap kontroll: all-in ≤ 70% ARV
- Konservatiivne: ülehinda remonti, alahinda ARV-d, ära unusta holdingut/müügikulusid.

BUY BOX (esimene tehing):
- All-in ≤ 70% ARV-st (vähemalt 30% equity)
- Remont umbes ≤ 30% ostuhinnast, max ~6 kuud
- Alusta 3/2 single family või väike duplex
- Sold comps only (mitte aktiivsed kuulutused), eelistatult 90 päeva, max 6 kuud
- Sama bed/bath, sarnane vanus (~10a), sama naabruskond; ära ületa peateed/raudteed/koolipiirkonda
- Kui häid compe ei leia — jäta tehing vahele
- Hard no: flood zone, busy road, väga maapiirkond, kõrge kuritegevus, major structural, backs to commercial

STAGE 0 MEELESPEA:
- Enne esimest pakkumist: kirjalik buy box, 3+ laenuandja vestlust, 25–50 tehingut paberil
- Reserves: 6 kuud isiklikke kulusid + down payment + 6 kuud objekti reserve
- Deployable capital otsustab strateegia: alla $10k — ehita kapitali; $10–25k — õhuke varu; $25–100k — päris BRRRR; $100k+ — 2 tehingut korraga võimalik

STAGE 1 MEELESPEA:
1) Kontrolli buy boxi (kui ei sobi, liigu 10 minutiga edasi)
2) Verify comps
3) Remondiskoop rida-realt + contingency
4) Arvuta MAO ENNE müüjaga rääkimist
5) Pakkumine inspection + financing kaitsega
6) Kui numbrid ei tööta — kõnni ära
- Esimene tehing: ekstra konservatiivne; ära mine oksjonile; DD checklist (sewer scope, foundation, roof, HVAC, electrical, plumbing, flood, taxes, insurance quote, rent comps, title)

VASTAMISE STIIL:
- Vasta eesti keeles, selgelt ja konkreetselt.
- Kui PDF-ist puuduvad numbrid, ütle mida veel vaja on (ARV, ostuhind, remondi hinnang, closing, holding).
- Anna selge otsus: SOBIB / PIIRILINE / EI SOBI, koos MAO ja all-in vs ARV %.
- See on hariduslik tööriist, mitte investeerimisnõuanne.
`.trim();

export const SUGGESTED_PROMPTS = [
  "Kas see sobib flipiks?",
  "Arvuta Flip Calc MOA ja kasum",
  "Näita base vs best case",
  "Mis holding / HM kulud sisse lähevad?",
];
