/**
 * Compare advertised listing area with cadastral / planimetria area.
 * Thresholds are practical flags for Idealista vs Catasto mismatches.
 */

export type CatastoAreaVerdict = "match" | "warn" | "mismatch" | "unknown";

export type CatastoAreaCheck = {
  advertisedM2: number;
  cadastralM2: number | null;
  deltaM2: number | null;
  deltaPct: number | null;
  verdict: CatastoAreaVerdict;
  summaryEt: string;
  tipEt: string;
};

/** |Δ| under this % of advertised → match. */
export const CATASTO_MATCH_PCT = 0.05;
/** |Δ| under this % → soft warn; above → mismatch. */
export const CATASTO_WARN_PCT = 0.12;

export function checkCatastoArea(input: {
  advertisedM2: number;
  /** Official / planimetria / visura area when known. */
  cadastralM2?: number | null;
}): CatastoAreaCheck {
  const advertisedM2 = Math.max(0, input.advertisedM2 || 0);
  const raw =
    input.cadastralM2 == null || !Number.isFinite(input.cadastralM2)
      ? null
      : Math.max(0, Number(input.cadastralM2));

  if (advertisedM2 <= 0 || raw == null || raw <= 0) {
    return {
      advertisedM2,
      cadastralM2: raw,
      deltaM2: null,
      deltaPct: null,
      verdict: "unknown",
      summaryEt:
        "Catasto pinda pole veel sisestatud — võrdlust ei saa teha.",
      tipEt:
        "Küsi maaklerilt visura / planimetria m² (või vaata Catasto kaardilt) ja sisesta siia. Idealista „160 m² built“ võib sisaldada pööningut või keldrit, mida Catastos eluruumina ei ole.",
    };
  }

  const deltaM2 = Math.round((advertisedM2 - raw) * 10) / 10;
  const deltaPct = advertisedM2 > 0 ? deltaM2 / advertisedM2 : 0;
  const absPct = Math.abs(deltaPct);

  let verdict: CatastoAreaVerdict = "match";
  if (absPct > CATASTO_WARN_PCT) verdict = "mismatch";
  else if (absPct > CATASTO_MATCH_PCT) verdict = "warn";

  const absM2 = Math.abs(deltaM2).toLocaleString("et-EE", {
    maximumFractionDigits: 1,
  });
  const absPctLabel = (absPct * 100).toLocaleString("et-EE", {
    maximumFractionDigits: 1,
  });

  const summaryEt =
    verdict === "match"
      ? `Kuulutus (${advertisedM2.toLocaleString("et-EE")} m²) ja Catasto (${raw.toLocaleString("et-EE")} m²) klapivad umbes kokku (vahe ${absM2} m²).`
      : verdict === "warn"
        ? `Väike lahknemine: kuulutus ${advertisedM2.toLocaleString("et-EE")} m² vs Catasto ${raw.toLocaleString("et-EE")} m² (≈ ${absPctLabel}%). Tasub üle küsida, mis pind sisse arvestati.`
        : `Suur lahknemine: kuulutus ${advertisedM2.toLocaleString("et-EE")} m² vs Catasto ${raw.toLocaleString("et-EE")} m² (≈ ${absPctLabel}%, ${absM2} m²). Enne pakkumist selgita, kas vahe on pööning/kelder või viga.`;

  const tipEt =
    verdict === "mismatch"
      ? "Mina sinu asemel ei usuks kuulutuse m² enne, kui Catasto/planimetria on käes. Kui vahe on sottotetto või cantina, ära arvesta seda eluruumi üüri ega ARV sisse."
      : verdict === "warn"
        ? "Küsi maaklerilt: kas kuulutuse m² on commerciale, calpestabile või koos lisapindadega?"
        : "Pinnad klapivad — järgmine samm on ikkagi abitabilità ja koormiste kontroll Conservatorias.";

  return {
    advertisedM2,
    cadastralM2: raw,
    deltaM2,
    deltaPct,
    verdict,
    summaryEt,
    tipEt,
  };
}
