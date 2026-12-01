import { compareListingToOmi } from "./omi-bands";
import { detectItalyListingFlags, inferLiquidityBand } from "./italy-flags";
import {
  GOOD_FLIP_PROFIT,
  GOOD_NET_YIELD,
  listingProfitSnapshot,
  type ListingProfitSnapshot,
} from "./listing-score";
import type { Listing } from "./types";

export type ItalyInsights = {
  headline: string;
  pros: string[];
  cons: string[];
};

function shortNote(note: string, max = 110): string {
  const one = note.replace(/\s+/g, " ").trim();
  if (one.length <= max) return one;
  return `${one.slice(0, max - 1).trim()}…`;
}

/**
 * Deterministic Italy-focused pros/cons (Kurby-style insights without US data).
 * Uses OMI, liquidity, listing flags, and profit snapshot.
 */
export function buildItalyInsights(
  listing: Listing,
  opts?: {
    rentPerM2?: number;
    snapshot?: ListingProfitSnapshot;
    /** Prefer live analysis figures when the report page already computed them. */
    cashflowMonthly?: number;
    netYield?: number | null;
    flipProfit?: number | null;
  },
): ItalyInsights {
  const snapshot =
    opts?.snapshot ??
    listingProfitSnapshot(listing, {
      rentPerM2: opts?.rentPerM2,
      renovateFocus: Boolean(listing.needsRenovation),
    });
  const cashflowMonthly = opts?.cashflowMonthly ?? snapshot.cashflowMonthly;
  const netYield = opts?.netYield !== undefined ? opts.netYield : snapshot.netYield;
  const flipProfit =
    opts?.flipProfit !== undefined ? opts.flipProfit : snapshot.flipProfit;
  const omi = compareListingToOmi(listing, snapshot.rentPerM2);
  const flags = detectItalyListingFlags({
    text: listing.description,
    city: listing.city,
    region: listing.region,
    address: listing.address,
    needsRenovation: listing.needsRenovation,
  });
  const liquidity = inferLiquidityBand({
    city: listing.city,
    region: listing.region,
    address: listing.address,
    description: listing.description,
  });

  const pros: string[] = [];
  const cons: string[] = [];

  if (omi.vsSale === "below") {
    pros.push(
      `Hind ${Math.round(omi.listingPerM2).toLocaleString("et-EE")} €/m² on alla OMI vahemiku — ruumi pakkumiseks.`,
    );
  } else if (omi.vsSale === "in-band") {
    pros.push(
      `€/m² jääb OMI vahemikku (${omi.band.saleMin}–${omi.band.saleMax}) — turg ei karju ülehinda.`,
    );
  } else {
    cons.push(
      `€/m² on üle OMI vahemiku — mine pakkumisega alla või nõua head remondi-/üüriargumenti.`,
    );
  }

  if ((netYield ?? 0) >= GOOD_NET_YIELD && cashflowMonthly >= 0) {
    pros.push(
      `Neto ~${((netYield ?? 0) * 100).toLocaleString("et-EE", { maximumFractionDigits: 1 })}% ja rahavoog positiivne (~${Math.round(cashflowMonthly)} €/kuu).`,
    );
  } else if ((netYield ?? 0) > 0 && cashflowMonthly >= 0) {
    pros.push(
      `Rahavoog püsib plussis (~${Math.round(cashflowMonthly)} €/kuu), kuigi neto on tagasihoidlik.`,
    );
  } else if (cashflowMonthly < 0) {
    cons.push(
      `Rahavoog pärast mutuo on negatiivne (~${Math.abs(Math.round(cashflowMonthly)).toLocaleString("et-EE")} €/kuu miinuses) — üür või LTV peab paranema.`,
    );
  }

  if (flipProfit != null && flipProfit >= GOOD_FLIP_PROFIT) {
    pros.push(
      `Flip-puhver pärast remonti ~${Math.round(flipProfit).toLocaleString("et-EE")} € (ARV − pakkumine − reno).`,
    );
  } else if (flipProfit != null && flipProfit < 0) {
    cons.push(
      `Pärast remonti jääks ARV pealt miinus (~${Math.abs(Math.round(flipProfit)).toLocaleString("et-EE")} €) — ära usu kuulutuse hinda enne Prezzari eelarvet.`,
    );
  }

  if (liquidity === "high") {
    pros.push("Likviidsus tundub kõrgem (linn / rannik) — üür ja väljumine lihtsamad.");
  }

  for (const flag of flags) {
    if (flag.kind === "renovation" && (flipProfit ?? 0) >= GOOD_FLIP_PROFIT) {
      // Already covered as flip buffer pro; keep reno as soft con.
      cons.push(shortNote(flag.note));
      continue;
    }
    cons.push(shortNote(flag.note));
  }

  const uniq = (items: string[]) => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of items) {
      const key = item.slice(0, 48).toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
    return out;
  };

  const pros2 = uniq(pros).slice(0, 2);
  const cons2 = uniq(cons).slice(0, 2);

  while (pros2.length < 2) {
    pros2.push(
      pros2.length === 0
        ? "Vaatamist väärt, kui Catasto/Conservatoria klapivad."
        : "Võrdle OMI üüri ja sulgemiskulusid enne pakkumist.",
    );
  }
  while (cons2.length < 2) {
    cons2.push(
      cons2.length === 0
        ? "Kontrolli abitabilità, APE ja spese condominiali kohapeal."
        : "Ära lõpeta tehingut enne visura + eelarve kinnitust.",
    );
  }

  const headline =
    snapshot.badge != null
      ? `${snapshot.badge} · ${listing.city || listing.region || "Italia"}`
      : `Esmane vaade · ${listing.city || listing.region || "Italia"}`;

  return { headline, pros: pros2, cons: cons2 };
}

/** Compact text for push / digest lines. */
export function formatInsightsForNotify(insights: ItalyInsights): string {
  const plus = insights.pros.map((p) => `+ ${p}`).join(" ");
  const minus = insights.cons.map((c) => `− ${c}`).join(" ");
  return `${plus} ${minus}`;
}
