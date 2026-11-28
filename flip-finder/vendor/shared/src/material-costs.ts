/**
 * DIY material cost template inspired by Italian renovation breakdowns
 * (shell / MEP / finishes / fixtures). Reference: ~70 m² villa gut remodel,
 * materials only — no contractor labour.
 */

export const MATERIAL_REF_AREA_M2 = 70;

export type MaterialLine = {
  id: string;
  title: string;
  detail: string;
  /** Cost at MATERIAL_REF_AREA_M2. */
  baseAmount: number;
  /** Scaled to the listing area. */
  amount: number;
};

export type MaterialCategory = {
  id: string;
  title: string;
  lines: MaterialLine[];
  subtotal: number;
};

export type MaterialBreakdown = {
  referenceArea: number;
  area: number;
  scale: number;
  categories: MaterialCategory[];
  total: number;
  note: string;
};

type LineDef = {
  id: string;
  title: string;
  detail: string;
  baseAmount: number;
};

type CategoryDef = {
  id: string;
  title: string;
  lines: LineDef[];
};

const TEMPLATE: CategoryDef[] = [
  {
    id: "shell",
    title: "Niiskus, veekindlus ja karkass",
    lines: [
      {
        id: "drainage",
        title: "Välisdrenaaž ja niiskustõke",
        detail:
          "Perforeeritud drenaažitorud, kruus, dimple-membraan, bituumenkate",
        baseAmount: 1200,
      },
      {
        id: "terrace-water",
        title: "Terrassi veekindlus ja kalle",
        detail: "Kallakukrohv, vedel veekindel membraan, klaaskiudvõrk",
        baseAmount: 850,
      },
      {
        id: "masonry",
        title: "Müüritööd / avade muutmine",
        detail: "Tellised, mört, sillused (planeeringu muudatused)",
        baseAmount: 1100,
      },
    ],
  },
  {
    id: "mep",
    title: "Tehnosüsteemid (elekter, vesi, kliima)",
    lines: [
      {
        id: "rewire",
        title: "Täisjuhtmestus ja kilp",
        detail:
          "Vaskkaabel, gofreeritud torud, harukarbid, peakilp RCD/kaitselülititega, lülitid/pesad",
        baseAmount: 1450,
      },
      {
        id: "plumbing",
        title: "Vannitoa ja köögi torustik",
        detail: "PEX/Alpex torud, kollektorid, isolatsioon, äravoolutorud",
        baseAmount: 850,
      },
      {
        id: "hvac",
        title: "Kliima (multi-split)",
        detail: "Inverter multi-split küte/jahutus tsoonidega",
        baseAmount: 2200,
      },
    ],
  },
  {
    id: "finishes",
    title: "Siseviimistlus",
    lines: [
      {
        id: "ceiling",
        title: "Ripplae / karkassi alus",
        detail: "UD/CD profiilid, kipsplaat, kruvid, vuugilint, pahtel",
        baseAmount: 950,
      },
      {
        id: "walls-paint",
        title: "Seinad ja värvimine",
        detail: "Niiskuskindel krohv, peenviimistlus, hingav sise-/välisvärv",
        baseAmount: 1150,
      },
      {
        id: "flooring",
        title: "Põrandad ja plaadid",
        detail:
          "Isemäärduv aluspõrand, liim, vuugitäide, suured plaadid, accent-plaatimine",
        baseAmount: 2600,
      },
    ],
  },
  {
    id: "fixtures",
    title: "Sisustus, sanitaar ja õueala",
    lines: [
      {
        id: "windows",
        title: "Aknad ja välisuksed",
        detail: "Energiasäästlikud topeltklaasid, terrassiuksed",
        baseAmount: 2900,
      },
      {
        id: "sanitary",
        title: "Sanitaartehnika",
        detail:
          "Dušialus klaasiga, ripptoalet, valamukapp, bidee, matt-must armatuur",
        baseAmount: 1400,
      },
      {
        id: "outdoor",
        title: "Õueala / aed (valikuline)",
        detail: "Basseini või aia algkomplekt, servad, muld — maapiirkonna objektidele",
        baseAmount: 1650,
      },
    ],
  },
];

function roundEuro(n: number): number {
  return Math.round(n / 10) * 10;
}

export function materialCostBreakdown(area: number): MaterialBreakdown {
  const safeArea =
    Number.isFinite(area) && area > 0 ? area : MATERIAL_REF_AREA_M2;
  const scale = safeArea / MATERIAL_REF_AREA_M2;

  const categories: MaterialCategory[] = TEMPLATE.map((cat) => {
    const lines: MaterialLine[] = cat.lines.map((line) => ({
      ...line,
      amount: roundEuro(line.baseAmount * scale),
    }));
    return {
      id: cat.id,
      title: cat.title,
      lines,
      subtotal: lines.reduce((s, l) => s + l.amount, 0),
    };
  });

  const total = categories.reduce((s, c) => s + c.subtotal, 0);

  return {
    referenceArea: MATERIAL_REF_AREA_M2,
    area: safeArea,
    scale,
    categories,
    total,
    note:
      "DIY materjalide hinnang Itaalia täisremondi mallil (ilma tööjõuta). Skaleeritud objekti m² järgi; kohanda ridu vastavalt seisukorrale.",
  };
}

export function materialBreakdownTotal(area: number): number {
  return materialCostBreakdown(area).total;
}
