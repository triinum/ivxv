"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { formatArea, formatEuro, formatPct, formatRooms } from "@flip-finder/shared";
import type { ItalyFlag, Listing } from "@flip-finder/shared";

export type ObjectTabId =
  | "overview"
  | "analysis"
  | "financing"
  | "omi"
  | "yield"
  | "reno"
  | "registers"
  | "mentor";

export const OBJECT_TABS: { id: ObjectTabId; label: string }[] = [
  { id: "overview", label: "Objekti detailid" },
  { id: "analysis", label: "Analüüs & MAO" },
  { id: "financing", label: "Rahastus" },
  { id: "omi", label: "OMI & turg" },
  { id: "yield", label: "Tootlus & kulud" },
  { id: "reno", label: "Remont" },
  { id: "registers", label: "Registrid" },
  { id: "mentor", label: "Intelligence" },
];

function listingPortalLabel(url: string): string {
  if (/immobiliare\.it/i.test(url)) return "Immobiliare";
  if (/idealista\.it/i.test(url)) return "Idealista";
  return "Kuulutus";
}

function conditionLabel(needsRenovation?: boolean, flagCount = 0): {
  total: string;
  exterior: string;
  interior: string;
  kitchen: string;
  bath: string;
  risk: string;
  riskLevel: "low" | "mid" | "high";
} {
  if (needsRenovation) {
    return {
      total: "Nõrk",
      exterior: "Keskmine",
      interior: "Nõrk",
      kitchen: "Nõrk",
      bath: "Keskmine",
      risk: flagCount >= 2 ? "Kõrge" : "Keskmine",
      riskLevel: flagCount >= 2 ? "high" : "mid",
    };
  }
  return {
    total: "Keskmine",
    exterior: "Keskmine",
    interior: "Hea",
    kitchen: "Keskmine",
    bath: "Hea",
    risk: flagCount >= 2 ? "Keskmine" : "Madal",
    riskLevel: flagCount >= 2 ? "mid" : "low",
  };
}

function ScoreBar({
  label,
  value,
  tone = "mid",
}: {
  label: string;
  value: string;
  tone?: "low" | "mid" | "high" | "good";
}) {
  const fill =
    tone === "good"
      ? "w-[78%] bg-emerald-500"
      : tone === "high"
        ? "w-[88%] bg-orange-500"
        : tone === "low"
          ? "w-[32%] bg-emerald-400"
          : "w-[55%] bg-sky-500";
  return (
    <div className="min-w-[7.5rem] flex-1 space-y-1.5">
      <p className="text-[0.65rem] font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-200/80">
        <div className={`h-full rounded-full ${fill}`} />
      </div>
      <p className="text-xs font-semibold text-slate-800">{value}</p>
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-slate-100 py-1.5 text-[0.8rem] last:border-b-0">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-medium text-slate-900">{value}</span>
    </div>
  );
}

export function ObjectSummaryBoard({
  listing,
  tab,
  onTabChange,
  arv,
  omiLow,
  omiHigh,
  listingPerM2,
  offer,
  maoHint,
  rentMonthly,
  gross,
  net,
  cashflowMonthly,
  cashNeeded,
  equityEur,
  equityPct,
  ltv,
  loanAmount,
  monthlyLoan,
  verdict,
  score,
  flags,
  zone,
  omiSource,
}: {
  listing: Listing;
  tab: ObjectTabId;
  onTabChange: (tab: ObjectTabId) => void;
  arv: number;
  omiLow: number;
  omiHigh: number;
  listingPerM2: number;
  offer: number;
  maoHint: number | null;
  rentMonthly: number;
  gross: number | null;
  net: number | null;
  cashflowMonthly: number;
  cashNeeded: number;
  equityEur: number;
  equityPct: number;
  ltv: number;
  loanAmount: number;
  monthlyLoan: number;
  verdict: string;
  score: number;
  flags: ItalyFlag[];
  zone?: string;
  omiSource: string;
}) {
  const cond = conditionLabel(listing.needsRenovation, flags.length);
  const equityTone =
    equityPct >= 0.35 ? "Hea" : equityPct >= 0.15 ? "Keskmine" : "Madal";
  const ringPct = Math.max(0, Math.min(100, Math.round(equityPct * 100)));

  return (
    <div className="space-y-4">
      <header className="ff-object-topbar">
        <div className="min-w-0 space-y-1">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-slate-500">
            <Link href="/" className="hover:text-slate-800 hover:underline">
              ← Otsing
            </Link>
            {" · "}
            {listing.city}
            {listing.region ? ` · ${listing.region}` : ""}
          </p>
          <h1 className="truncate font-display text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl">
            {listing.address}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-800">
            {listing.needsRenovation ? "Da ristrutturare" : "Turul"}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-700">
            {verdict} · {score}/100
          </span>
          <a
            href={listing.listingUrl}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "h-8",
            })}
          >
            {listingPortalLabel(listing.listingUrl)} ↗
          </a>
          <button
            type="button"
            className={buttonVariants({
              variant: "ghost",
              size: "sm",
              className: "h-8",
            })}
            onClick={() => onTabChange("analysis")}
          >
            Analüüs
          </button>
        </div>
      </header>

      <div className="ff-object-cards">
        {/* 1 · Overview */}
        <section className="ff-object-card">
          <div className="ff-object-thumb" aria-hidden>
            <span className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-white/90">
              {listing.city}
            </span>
            <span className="font-display text-lg font-semibold text-white">
              {formatEuro(listing.price)}
            </span>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 border-b border-slate-100 pb-2 text-xs font-medium text-slate-700">
            <span>{formatRooms(listing.rooms)}</span>
            <span>{formatArea(listing.area)}</span>
            <span>{listingPerM2.toLocaleString("et-EE")} €/m²</span>
          </div>
          <div className="mt-1">
            <MetaRow label="Tüüp" value="Elamu / appartamento" />
            <MetaRow
              label="Staatus"
              value={listing.needsRenovation ? "Remonti vajav" : "Müügis"}
            />
            <MetaRow label="Allikas" value={listing.source} />
            <MetaRow
              label="Energiamärgis"
              value={listing.energyLabel || "Määramata"}
            />
            <MetaRow
              label="Küte"
              value={listing.heating || "Määramata"}
            />
            <MetaRow label="Provints / linn" value={listing.city} />
            <MetaRow
              label="Regioon"
              value={listing.region || "—"}
            />
          </div>
        </section>

        {/* 2 · Value */}
        <section className="ff-object-card">
          <p className="ff-object-card-kicker">Väärtus</p>
          <p className="text-[0.7rem] font-medium uppercase tracking-wide text-slate-500">
            Hinnanguline ARV
          </p>
          <p className="font-display text-3xl font-bold tabular-nums text-slate-950">
            {formatEuro(arv)}
          </p>
          <p className="text-sm text-slate-600">
            Kuulutus{" "}
            <span className="font-semibold tabular-nums text-slate-900">
              {formatEuro(listing.price)}
            </span>
          </p>
          <div className="mt-3 space-y-2 rounded-lg bg-slate-50 px-3 py-2.5">
            <div className="flex justify-between text-xs text-slate-500">
              <span>OMI madal</span>
              <span>OMI kõrge</span>
            </div>
            <div className="relative h-2 rounded-full bg-slate-200">
              <div className="absolute inset-y-0 left-[10%] right-[10%] rounded-full bg-gradient-to-r from-sky-300 to-teal-400" />
              <div
                className="absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-white bg-slate-900 shadow"
                style={{
                  left: `${Math.max(
                    8,
                    Math.min(
                      92,
                      omiHigh > omiLow
                        ? ((listing.price - omiLow) / (omiHigh - omiLow)) * 80 +
                            10
                        : 50,
                    ),
                  )}%`,
                }}
              />
            </div>
            <div className="flex justify-between text-xs font-medium tabular-nums text-slate-800">
              <span>{formatEuro(omiLow)}</span>
              <span>{formatEuro(omiHigh)}</span>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-md border border-slate-100 px-2 py-1.5">
              <p className="text-slate-500">OMI allikas</p>
              <p className="font-medium text-slate-900">{omiSource}</p>
            </div>
            <div className="rounded-md border border-slate-100 px-2 py-1.5">
              <p className="text-slate-500">Tsoon</p>
              <p className="font-medium text-slate-900">{zone || "—"}</p>
            </div>
          </div>
        </section>

        {/* 3 · Deal structure */}
        <section className="ff-object-card">
          <p className="ff-object-card-kicker">Ost & võlg</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[0.7rem] uppercase tracking-wide text-slate-500">
                LTV
              </p>
              <p className="font-display text-2xl font-bold tabular-nums">
                {formatPct(ltv)}
              </p>
            </div>
            <div>
              <p className="text-[0.7rem] uppercase tracking-wide text-slate-500">
                Mutuo
              </p>
              <p className="font-display text-2xl font-bold tabular-nums">
                {formatEuro(loanAmount)}
              </p>
            </div>
          </div>
          <div className="mt-3 space-y-1">
            <MetaRow label="Pakkumine 90%" value={formatEuro(offer)} />
            <MetaRow
              label="Kuumakse"
              value={formatEuro(monthlyLoan, true)}
            />
            <MetaRow label="Cash needed" value={formatEuro(cashNeeded)} />
            <MetaRow
              label="MAO (max ost)"
              value={maoHint != null ? formatEuro(Math.max(0, maoHint)) : "—"}
            />
          </div>
          <button
            type="button"
            onClick={() => onTabChange("financing")}
            className="mt-3 w-full rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-100"
          >
            Kes rahastaks →
          </button>
        </section>

        {/* 4 · Opportunity */}
        <section className="ff-object-card">
          <p className="ff-object-card-kicker">Võimalus</p>
          <div className="flex items-center gap-4">
            <div
              className="relative grid h-[5.5rem] w-[5.5rem] shrink-0 place-items-center rounded-full"
              style={{
                background: `conic-gradient(#0d9488 0 ${ringPct}%, #e2e8f0 ${ringPct}% 100%)`,
              }}
            >
              <div className="grid h-[3.9rem] w-[3.9rem] place-items-center rounded-full bg-white text-center">
                <span className="text-[0.65rem] font-semibold uppercase text-slate-500">
                  Equity
                </span>
                <span className="font-display text-sm font-bold tabular-nums">
                  {formatPct(equityPct)}
                </span>
              </div>
            </div>
            <div>
              <p className="text-[0.7rem] uppercase tracking-wide text-slate-500">
                Hinnanguline equity
              </p>
              <p className="font-display text-2xl font-bold tabular-nums text-slate-950">
                {formatEuro(Math.max(0, equityEur))}
              </p>
              <p className="text-xs font-medium text-teal-700">{equityTone}</p>
            </div>
          </div>
          <div className="mt-3 space-y-1">
            <MetaRow label="Üür / kuu" value={formatEuro(rentMonthly, true)} />
            <MetaRow
              label="Brutotootlus"
              value={gross != null ? formatPct(gross) : "—"}
            />
            <MetaRow
              label="Netotootlus"
              value={net != null ? formatPct(net) : "—"}
            />
            <MetaRow
              label="Cash flow"
              value={formatEuro(cashflowMonthly, true)}
            />
          </div>
          <button
            type="button"
            onClick={() => onTabChange("yield")}
            className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            Ava tootlus →
          </button>
        </section>
      </div>

      <section className="ff-object-intel">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-slate-900">
            Flip Finder Intelligence
          </p>
          <button
            type="button"
            className="text-xs font-medium text-sky-800 underline-offset-2 hover:underline"
            onClick={() => onTabChange("mentor")}
          >
            Vaata täisaruannet
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-4">
          <ScoreBar label="Üldseisund" value={cond.total} tone="mid" />
          <ScoreBar label="Välisfassaad" value={cond.exterior} tone="mid" />
          <ScoreBar
            label="Interjöör"
            value={cond.interior}
            tone={listing.needsRenovation ? "mid" : "good"}
          />
          <ScoreBar
            label="Köök"
            value={cond.kitchen}
            tone={listing.needsRenovation ? "high" : "mid"}
          />
          <ScoreBar label="Vannituba" value={cond.bath} tone="good" />
          <ScoreBar
            label="Riskifaktor"
            value={cond.risk}
            tone={cond.riskLevel === "high" ? "high" : cond.riskLevel}
          />
        </div>
        {flags.length ? (
          <p className="mt-3 text-xs leading-5 text-slate-600">
            Lipud: {flags.map((f) => f.label).join(" · ")}
          </p>
        ) : (
          <p className="mt-3 text-xs text-slate-500">
            Tõsiseid Itaalia lippe tekstist ei leitud — kontrolli siiski
            Catastot ja APE-d.
          </p>
        )}
      </section>

      <nav className="ff-object-tabs" aria-label="Objekti sektsioonid">
        {OBJECT_TABS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`ff-object-tab ${active ? "is-active" : ""}`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
