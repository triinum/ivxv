"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  acquisitionCosts,
  buildDealMemo,
  buildItalyInsights,
  capRate,
  cashNeeded,
  cashOnCash,
  cashflow,
  compareListingToOmi,
  defaultRenoJobs,
  downPayment,
  estimateArv,
  grossYield,
  loanPaymentFor,
  loanPrincipal,
  materialCostBreakdown,
  monthlyRent,
  offerPrice,
  paybackYears,
  profitAfterReno,
  profitIfArv,
  selectedRenoTotal,
  prezzarioForRegion,
  capitalRenoPerM2ForRegion,
  YIELD_RESERVE,
  LOAN_LTV,
  LOAN_RATE,
  LOAN_YEARS,
  OMI_DATA_META,
  DATA_SOURCES,
  ANCE_PREZZARI_HUB,
  BONUS_RISTRUTTURAZIONI_INFO,
  catastoWfsCapabilitiesUrl,
  catastoWmsCapabilitiesUrl,
  CATASTO_WFS_DOCS_URL,
} from "@flip-finder/shared";
import { formatArea, formatEuro, formatPct, formatRooms } from "@flip-finder/shared";
import {
  catastoUrl,
  conservatoriaUrl,
  geoportaleCatastoUrl,
} from "@flip-finder/shared";
import { Button } from "@/components/ui/button";
import type {
  AdvisorAdvice,
  Listing,
  OmiBand,
  RenoJob,
} from "@flip-finder/shared";
import { CapitalGainsTool } from "@/components/capital-gains-tool";
import { PurchaseCostsTool } from "@/components/purchase-costs-tool";
import { CatastoCheckTool } from "@/components/catasto-check-tool";
import { MaoDealAnalyzer } from "@/components/mao-deal-analyzer";

function listingPortalLabel(url: string): string {
  if (/immobiliare\.it/i.test(url)) return "Immobiliare";
  if (/idealista\.it/i.test(url)) return "Idealista";
  return "kuulutus";
}

export function AnalysisView({
  listing,
  rentPerM2,
}: {
  listing: Listing;
  rentPerM2: number;
}) {
  const [arvOverride, setArvOverride] = useState<string | null>(null);
  const [maintenance, setMaintenance] = useState("0");
  const [ltvPct, setLtvPct] = useState(String(Math.round(LOAN_LTV * 100)));
  const [loanRatePct, setLoanRatePct] = useState(
    String(Math.round(LOAN_RATE * 10000) / 100),
  );
  const [loanYears, setLoanYears] = useState(String(LOAN_YEARS));
  const [liveBand, setLiveBand] = useState<OmiBand | null>(null);
  const [jobs, setJobs] = useState<RenoJob[]>(() =>
    defaultRenoJobs(listing.area, listing.region),
  );
  const [liveMeta, setLiveMeta] = useState<{
    zornadeConfigured: boolean;
    parcelId?: number;
    zone?: string;
    wfsBbox?: string | null;
  }>({ zornadeConfigured: false });
  const [advice, setAdvice] = useState<AdvisorAdvice | null>(null);
  const [adviceProvider, setAdviceProvider] = useState<string | null>(null);
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [closingTotal, setClosingTotal] = useState<number | null>(null);
  const [closingAllIn, setClosingAllIn] = useState<number | null>(null);
  const [closingRatio, setClosingRatio] = useState<number | null>(null);
  const onClosingChange = useCallback(
    (total: number, allIn: number, ratio: number) => {
      setClosingTotal((prev) => (prev === total ? prev : total));
      setClosingAllIn((prev) => (prev === allIn ? prev : allIn));
      setClosingRatio((prev) => (prev === ratio ? prev : ratio));
    },
    [],
  );

  const regionHint = listing.region || liveBand?.region || undefined;
  const prezzario = useMemo(
    () => prezzarioForRegion(regionHint),
    [regionHint],
  );
  const renoPerM2 = useMemo(
    () => capitalRenoPerM2ForRegion(regionHint),
    [regionHint],
  );

  const materials = useMemo(
    () => materialCostBreakdown(listing.area, regionHint),
    [listing.area, regionHint],
  );

  useEffect(() => {
    const params = new URLSearchParams({
      address: listing.address,
      city: listing.city,
      price: String(listing.price),
      area: String(listing.area),
    });
    if (listing.region) params.set("region", listing.region);
    let cancelled = false;
    fetch(`/api/omi/lookup?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setLiveMeta({
          zornadeConfigured: Boolean(data.zornadeConfigured),
          parcelId: data.live?.parcelId,
          zone: data.live?.zone,
          wfsBbox: data.sources?.catastoWfsBbox ?? null,
        });
        if (data.liveBand) setLiveBand(data.liveBand as OmiBand);
      })
      .catch(() => {
        /* offline / no key — keep open-data band */
      });
    return () => {
      cancelled = true;
    };
  }, [listing.address, listing.city, listing.region, listing.price, listing.area]);

  const omi = useMemo(
    () => compareListingToOmi(listing, rentPerM2, liveBand ?? undefined),
    [listing, rentPerM2, liveBand],
  );

  const renoTotal = selectedRenoTotal(jobs);
  const afterRenoMode = listing.needsRenovation || renoTotal > 0;

  const arvEstimate = useMemo(
    () =>
      estimateArv(listing, {
        afterReno: afterRenoMode,
        band: liveBand ?? undefined,
      }),
    [listing, afterRenoMode, liveBand],
  );

  const effectiveRentPerM2 =
    rentPerM2 > 0 ? rentPerM2 : (omi.band.rentMin + omi.band.rentMax) / 2;

  const rent = monthlyRent(listing.area, effectiveRentPerM2);
  const offer = offerPrice(listing.price);
  const arvParsed =
    arvOverride != null && arvOverride.trim() !== ""
      ? Number(arvOverride.replace(",", "."))
      : null;
  const arvValue =
    arvParsed != null && Number.isFinite(arvParsed)
      ? arvParsed
      : arvEstimate.arv;
  const arvIsAuto = arvOverride == null;
  const profit = profitIfArv(arvValue, offer);
  const ltv =
    Math.min(
      1,
      Math.max(0, (Number(ltvPct.replace(",", ".")) || LOAN_LTV * 100) / 100),
    );
  const loanRate =
    Math.max(0, (Number(loanRatePct.replace(",", ".")) || LOAN_RATE * 100) / 100);
  const years = Math.max(
    1,
    Math.round(Number(loanYears.replace(",", ".")) || LOAN_YEARS),
  );
  const financed = loanPrincipal(offer, ltv);
  const loan = loanPaymentFor(offer, ltv, loanRate, years);
  const maint = Number(maintenance.replace(",", ".")) || 0;
  const flow = cashflow(rent, maint, loan);
  const afterReno = profitAfterReno(arvValue, offer, renoTotal);
  const closing = useMemo(
    () =>
      acquisitionCosts({
        purchasePrice: offer,
        profile: "seconda-casa",
        includeAgency: true,
        loanAmount: financed,
        includeForeignExtras: true,
      }),
    [offer, financed],
  );
  const effectiveClosingTotal = closingTotal ?? closing.total;
  const effectiveClosingRatio = closingRatio ?? closing.totalPct;
  const equityDown = downPayment(offer, financed);
  const cashIn = cashNeeded({
    purchasePrice: offer,
    financed,
    purchaseCosts: effectiveClosingTotal,
    rehabCosts: renoTotal,
  });
  const noiAnnual = (rent - maint) * 12 * (1 - YIELD_RESERVE);
  const cap = capRate(noiAnnual, offer);
  const coc = cashOnCash(flow * 12, cashIn);
  const gross = grossYield(rent, listing.price);
  const net =
    listing.price > 0
      ? (rent * 12 * (1 - YIELD_RESERVE)) /
        (listing.price * (1 + effectiveClosingRatio))
      : null;
  const payback = paybackYears(rent, listing.price);
  const insights = useMemo(
    () =>
      buildItalyInsights(listing, {
        rentPerM2: effectiveRentPerM2,
        cashflowMonthly: flow,
        netYield: net,
        flipProfit: afterReno,
      }),
    [listing, effectiveRentPerM2, flow, net, afterReno],
  );

  const memo = useMemo(
    () =>
      buildDealMemo({
        listing,
        offer,
        rentPerM2: effectiveRentPerM2,
        netYield: net,
        cashflow: flow,
        renoTotal,
        omi: compareListingToOmi(listing, effectiveRentPerM2, liveBand ?? undefined),
        profitAfterReno: afterReno,
      }),
    [
      listing,
      offer,
      effectiveRentPerM2,
      net,
      flow,
      renoTotal,
      afterReno,
      liveBand,
    ],
  );

  const geoLink = useMemo(
    () => geoportaleCatastoUrl(listing.address),
    [listing.address],
  );

  useEffect(() => {
    const controller = new AbortController();
    setAdviceLoading(true);
    const timer = window.setTimeout(() => {
      fetch("/api/advice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          listing,
          rentPerM2: effectiveRentPerM2,
          offer,
          rentMonthly: rent,
          netYield: net,
          cashflow: flow,
          renoTotal,
          valueAfterReno: arvValue,
          profitAfterReno: afterReno,
          liveBand,
          condoFeesMonthly: maint,
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!data?.advice) return;
          setAdvice(data.advice as AdvisorAdvice);
          setAdviceProvider(
            typeof data.provider === "string" ? data.provider : null,
          );
        })
        .catch(() => {
          /* keep previous / empty */
        })
        .finally(() => setAdviceLoading(false));
    }, 450);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    listing,
    effectiveRentPerM2,
    offer,
    rent,
    net,
    flow,
    renoTotal,
    arvValue,
    afterReno,
    liveBand,
    maint,
  ]);

  function applyMaterialsToReno() {
    setJobs((all) =>
      all.map((j) =>
        j.key === "ristrutturazione"
          ? { ...j, enabled: true, amount: materials.total }
          : { ...j, enabled: false },
      ),
    );
  }

  const verdictTone =
    memo.verdict === "go"
      ? "bg-[color-mix(in_srgb,var(--go)_12%,white)] text-[var(--go)]"
      : memo.verdict === "no-go"
        ? "bg-destructive/10 text-destructive"
        : "bg-[color-mix(in_srgb,var(--warn)_12%,white)] text-[var(--warn)]";

  const omiValueLow = Math.round(omi.band.saleMin * listing.area);
  const omiValueHigh = Math.round(omi.band.saleMax * listing.area);
  const listingPerM2 = Math.round(omi.listingPerM2);
  const arvPerM2 =
    arvValue != null && listing.area > 0
      ? Math.round(arvValue / listing.area)
      : null;
  const estimatedReturn = net;
  const estimatedReturnAnnual =
    rent * 12 * (1 - YIELD_RESERVE);
  const quickAnswer = `Estimated return (neto tootlus) on ${estimatedReturn != null ? formatPct(estimatedReturn) : "—"}${coc != null ? ` · CoC ${formatPct(coc)}` : ""} · rahavoog ${formatEuro(flow, true)}/kuu. ${listing.address} (${formatRooms(listing.rooms)}, ${formatArea(listing.area)}) kuulub ${formatEuro(listing.price)} (${listingPerM2.toLocaleString("et-EE")} €/m²); pakkumine 90% = ${formatEuro(offer)}. Cash needed ~${formatEuro(cashIn)}; ARV pärast reno ${formatEuro(arvValue ?? 0)}. ${memo.summary}`;

  const navItems = [
    { href: "#return", label: "Return" },
    { href: "#mao", label: "MAO" },
    { href: "#hinnang", label: "Hinnang" },
    { href: "#insights", label: "Insights" },
    { href: "#mentor", label: "Mentor" },
    { href: "#omi", label: "OMI" },
    { href: "#kulud", label: "Kulud" },
    { href: "#tootlus", label: "Tootlus" },
    { href: "#remont", label: "Remont" },
    { href: "#registrid", label: "Registrid" },
  ] as const;

  return (
    <div className="ff-shell-report ff-rise flex min-h-full w-full flex-col gap-6 pb-16 pt-6 sm:pt-8">
      <p>
        <Link
          href="/"
          className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          ← Tagasi otsingusse
        </Link>
      </p>

      <nav className="ff-report-nav" aria-label="Aruande sektsioonid">
        <div className="flex gap-4 overflow-x-auto py-3 text-sm">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="shrink-0 font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>

      <section
        id="return"
        className="ff-panel space-y-4 border-[color-mix(in_srgb,var(--go)_28%,white)] bg-[color-mix(in_srgb,var(--go)_7%,white)] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--go)]">
              Estimated return · hinnanguline tootlus
            </p>
            <p
              className={`font-display text-5xl font-bold tracking-tight tabular-nums sm:text-6xl ${
                (estimatedReturn ?? 0) >= 0.06
                  ? "text-[var(--go)]"
                  : (estimatedReturn ?? 0) > 0
                    ? "text-foreground"
                    : "text-destructive"
              }`}
            >
              {estimatedReturn != null ? formatPct(estimatedReturn) : "—"}
            </p>
            <p className="max-w-xl text-sm text-muted-foreground">
              Neto tootlus pärast sulgemiskulusid
              {closingRatio != null || closing.totalPct
                ? ` (${formatPct(effectiveClosingRatio)})`
                : ""}
              . Aastane neto üür ~{formatEuro(estimatedReturnAnnual)} · CoC{" "}
              {coc != null ? formatPct(coc) : "—"} · cash flow{" "}
              <span className={flow >= 0 ? "text-[var(--go)]" : "text-destructive"}>
                {formatEuro(flow, true)}/kuu
              </span>
              .
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span
              className={`rounded-md px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${verdictTone}`}
            >
              {memo.verdict} · {memo.score}/100
            </span>
            {listing.needsRenovation ? (
              <span className="rounded-md bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">
                Da ristrutturare
              </span>
            ) : null}
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="ff-stat-tile bg-white/80">
            <dt>CoC</dt>
            <dd>{coc != null ? formatPct(coc) : "—"}</dd>
          </div>
          <div className="ff-stat-tile bg-white/80">
            <dt>Cash flow</dt>
            <dd className={flow >= 0 ? "text-[var(--go)]" : "text-destructive"}>
              {formatEuro(flow, true)}
            </dd>
          </div>
          <div className="ff-stat-tile bg-white/80">
            <dt>Cap rate</dt>
            <dd>{cap != null ? formatPct(cap) : "—"}</dd>
          </div>
          <div className="ff-stat-tile bg-white/80">
            <dt>Cash needed</dt>
            <dd>{formatEuro(cashIn)}</dd>
          </div>
        </dl>
      </section>

      <MaoDealAnalyzer
        arv={arvValue ?? 0}
        area={listing.area}
        askingPrice={listing.price}
        region={regionHint}
        defaultIntensity={listing.needsRenovation ? "major" : "medium"}
        ltv={ltv}
      />

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6" id="hinnang">
          <header className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Tehinguaruanne · {omi.band.region}
              {liveMeta.zone ? ` · ${liveMeta.zone}` : ""}
            </p>
            <div className="space-y-2">
              <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                {listing.address}
              </h1>
              <p className="text-base text-muted-foreground">
                {formatRooms(listing.rooms)} · {formatArea(listing.area)} ·{" "}
                {listingPerM2.toLocaleString("et-EE")} €/m²
              </p>
            </div>

            <div className="ff-fact-rail">
              <span>{formatEuro(listing.price)}</span>
              <span>{formatRooms(listing.rooms)}</span>
              <span>{formatArea(listing.area)}</span>
              <span>{omi.band.region}</span>
              <span>
                <a
                  href={listing.listingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  {listingPortalLabel(listing.listingUrl)} ↗
                </a>
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                OMI {omi.band.source === "zornade" ? "live" : "open data"}
              </span>
            </div>

            <dl className="grid grid-cols-3 gap-2 sm:gap-3">
              <div className="ff-stat-tile">
                <dt>ARV</dt>
                <dd>{formatEuro(arvValue ?? 0)}</dd>
              </div>
              <div className="ff-stat-tile">
                <dt>OMI vahemik</dt>
                <dd className="text-base sm:text-lg">
                  {formatEuro(omiValueLow)}–{formatEuro(omiValueHigh)}
                </dd>
              </div>
              <div className="ff-stat-tile">
                <dt>€/m²</dt>
                <dd>{listingPerM2.toLocaleString("et-EE")}</dd>
              </div>
            </dl>

            <div className="ff-kiirvastus space-y-2">
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-[var(--go)]">
                Kiirvastus
              </p>
              <p>{quickAnswer}</p>
            </div>

            <section className="ff-panel space-y-3 p-4 sm:p-5">
              <h2 className="font-display text-lg font-semibold">
                Mida plaanid selle objektiga?
              </h2>
              <p className="text-sm text-muted-foreground">
                Vali fookus — hüppame õigesse sektsiooni.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  { href: "#mao", label: "Arvutan maksimaalse ostuhinna", hint: "ARV − reno − tehing − finants − kasum" },
                  { href: "#ost", label: "Ostan / teen pakkumise", hint: "90% offer + closing" },
                  { href: "#tootlus", label: "Hoian üürile", hint: "Cash flow · CoC · cap rate" },
                  { href: "#remont", label: "Renoveerin ja flipin", hint: "Prezzari + ARV" },
                ].map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className="rounded-xl border border-border bg-background px-3 py-3 transition hover:border-violet-300"
                  >
                    <span className="block text-sm font-semibold">{item.label}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {item.hint}
                    </span>
                  </a>
                ))}
              </div>
            </section>
          </header>
        </div>

        <aside className="ff-panel space-y-4 p-4 lg:sticky lg:top-16 lg:self-start sm:p-5">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Estimated return
          </p>
          <p
            className={`font-display text-4xl font-bold tracking-tight tabular-nums ${
              (estimatedReturn ?? 0) >= 0.06
                ? "text-[var(--go)]"
                : (estimatedReturn ?? 0) > 0
                  ? "text-foreground"
                  : "text-destructive"
            }`}
          >
            {estimatedReturn != null ? formatPct(estimatedReturn) : "—"}
          </p>
          <p className="text-sm text-muted-foreground">
            Neto · CoC {coc != null ? formatPct(coc) : "—"} ·{" "}
            {formatEuro(flow, true)}/kuu
          </p>

          <div className="border-t border-border pt-3">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              ARV pärast reno
            </p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums">
              {formatEuro(arvValue ?? 0)}
            </p>
            <p className="text-xs text-muted-foreground">
              {arvPerM2 != null ? `${arvPerM2.toLocaleString("et-EE")} €/m²` : "—"} ·{" "}
              {formatArea(listing.area)}
            </p>
          </div>

          <div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{formatEuro(omiValueLow)}</span>
              <span>OMI vahemik</span>
              <span>{formatEuro(omiValueHigh)}</span>
            </div>
            <div className="ff-range-track">
              <div className="ff-range-fill" />
            </div>
            <p className="mt-2 text-xs text-amber-800">
              Kuulutus {formatEuro(listing.price)} · pakkumine {formatEuro(offer)}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-2 border-t border-border pt-3 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Cash needed</dt>
              <dd className="font-semibold tabular-nums">{formatEuro(cashIn)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Cap rate</dt>
              <dd className="font-semibold tabular-nums">
                {cap != null ? formatPct(cap) : "—"}
              </dd>
            </div>
          </dl>

          <div className="rounded-xl bg-muted/60 px-3 py-3 text-sm">
            <p className="font-medium">{memo.title}</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              {memo.summary}
            </p>
          </div>

          <a
            href={listing.listingUrl}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ className: "ff-gradient-btn w-full" })}
          >
            Ava kuulutus →
          </a>
        </aside>
      </div>

      <section id="insights" className="ff-panel space-y-4 p-5 sm:p-6">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Itaalia insights
          </p>
          <h2 className="font-display text-2xl font-semibold">{insights.headline}</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-[color-mix(in_srgb,var(--go)_25%,white)] bg-[color-mix(in_srgb,var(--go)_6%,white)] p-4">
            <p className="text-sm font-semibold text-emerald-800">✓ Tugevused</p>
            <ul className="space-y-3">
              {insights.pros.map((p) => (
                <li key={p} className="text-sm leading-6">
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
            <p className="text-sm font-semibold text-amber-950">Tasub jälgida</p>
            <ul className="space-y-3">
              {insights.cons.map((c) => (
                <li key={c} className="text-sm leading-6">
                  {c}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
          {memo.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </section>

      <section id="mentor" className="ff-panel space-y-3 p-5 sm:p-6">
        <h2 className="font-display text-2xl font-semibold">
          Mentorina kohvilauas
        </h2>
        {adviceLoading && !advice ? (
          <p className="text-sm text-muted-foreground">Vaatan su kuulutust…</p>
        ) : advice ? (
          <>
            <p className="text-base font-semibold tracking-tight">
              {advice.headline}
            </p>
            <p className="text-sm leading-6">{advice.verdict_explanation}</p>
            {advice.pros?.length ? (
              <div className="space-y-2">
                <p className="text-sm font-medium">Mis mulle meeldib</p>
                <ul className="list-disc space-y-2 pl-5 text-sm leading-6">
                  {advice.pros.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {advice.risks?.length ? (
              <div className="space-y-2">
                <p className="text-sm font-medium">Kus ma ettevaatlik oleksin</p>
                <ul className="list-disc space-y-2 pl-5 text-sm leading-6">
                  {advice.risks.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </div>
            ) : advice.bullet_points?.length ? (
              <ul className="list-disc space-y-2 pl-5 text-sm leading-6">
                {advice.bullet_points.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            ) : null}
            {advice.suitable_for ? (
              <p className="text-sm leading-6">
                <span className="font-medium">Kellele sobib: </span>
                {advice.suitable_for}
              </p>
            ) : null}
            <p className="text-sm">
              <span className="font-medium">Mina sinu asemel: </span>
              {advice.actionable_tip}
            </p>
            {advice.discussion_prompt ? (
              <p className="text-sm italic leading-6 text-muted-foreground">
                {advice.discussion_prompt}
              </p>
            ) : null}
            <p className="text-xs text-muted-foreground">
              {adviceProvider === "openai"
                ? "Kirjutatud OpenAI abil arvutusandmete põhjal."
                : adviceProvider === "gemini"
                  ? "Kirjutatud Gemini abil arvutusandmete põhjal."
                  : "Kohalik mall (lisa OPENAI_API_KEY või GEMINI_API_KEY elavaks tekstiks)."}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Kokkuvõtet ei õnnestunud laadida.
          </p>
        )}
      </section>

      <Separator />

      <section id="omi" className="ff-panel space-y-4 p-5 sm:p-6">
        <h2 className="font-display text-2xl font-semibold">OMI turg</h2>
        <p className="text-sm text-muted-foreground">{omi.band.note}</p>
        <dl className="space-y-2 text-sm">
          <Row
            label="Kuulutus"
            value={`${Math.round(omi.listingPerM2).toLocaleString("et-EE")} €/m²`}
          />
          <Row
            label={`Müük ${omi.band.city ?? omi.band.region}`}
            value={`${omi.band.saleMin.toLocaleString("et-EE")}–${omi.band.saleMax.toLocaleString("et-EE")} €/m²`}
          />
          <Row
            label="Allikas"
            value={
              omi.band.source === "zornade"
                ? "Zornade live OMI"
                : omi.band.source === "omi-open-data"
                  ? "OMI open data"
                  : "hinnang"
            }
          />
          <Row
            label="Vs vahemik"
            value={
              omi.vsSale === "below"
                ? "alla vahemiku"
                : omi.vsSale === "above"
                  ? "üle vahemiku"
                  : "vahemikus"
            }
          />
          <Row
            label="Üür (OMI)"
            value={`${omi.band.rentMin}–${omi.band.rentMax} €/m²/kuu`}
          />
          <Row
            label="Kasutatud üür"
            value={`${effectiveRentPerM2.toLocaleString("et-EE", { maximumFractionDigits: 1 })} €/m²${rentPerM2 > 0 ? "" : " (OMI keskpaik)"}`}
          />
          {liveMeta.zone ? (
            <Row label="OMI tsoon" value={liveMeta.zone} />
          ) : null}
        </dl>
        <div className="flex flex-col gap-2 text-sm">
          <a
            href={OMI_DATA_META.officialUrl}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            Ametlik OMI (Agenzia delle Entrate)
          </a>
          <a
            href={OMI_DATA_META.ondataUrl}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            Ondata open data (CSV)
          </a>
          <a
            href={DATA_SOURCES.zornadeOmi}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            Zornade OMI API
            {liveMeta.zornadeConfigured
              ? liveBand
                ? " · live ühendatud"
                : " · võti olemas, tsooni ei leitud"
              : " · lisa ZORNADE_API_KEY live tsoonideks"}
          </a>
        </div>
      </section>

      <Separator />

      <section id="registrid" className="ff-panel space-y-4 p-5 sm:p-6">
        <h2 className="font-display text-2xl font-semibold">Catasto (INSPIRE / WFS)</h2>
        <p className="text-sm text-muted-foreground">
          Ametlik katastri kaart on tasuta WFS/WMS teenusena (INSPIRE). Visura
          näitab particella / foglio / subalterno; WFS annab piirid vektoriina.
        </p>
        <div className="flex flex-col gap-2 text-sm">
          <a href={catastoUrl()} target="_blank" rel="noreferrer" className="underline underline-offset-4">
            Ava visura catastale (Agenzia delle Entrate)
          </a>
          <a
            href={geoLink}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            Geoportale Catasto
          </a>
          <a
            href={CATASTO_WFS_DOCS_URL}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            Cartografia catastale WFS (dokumentatsioon)
          </a>
          <a
            href={catastoWfsCapabilitiesUrl()}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            WFS GetCapabilities
          </a>
          <a
            href={catastoWmsCapabilitiesUrl()}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            WMS GetCapabilities
          </a>
          {liveMeta.wfsBbox ? (
            <a
              href={liveMeta.wfsBbox}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4"
            >
              WFS GetFeature selle asukoha ümber
              {liveMeta.parcelId ? ` (FID ${liveMeta.parcelId})` : ""}
            </a>
          ) : null}
        </div>
      </section>

      <Separator />

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Andmeallikad</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
          <li>
            <span className="text-foreground">OMI turuhinnad</span> — Agenzia
            delle Entrate open data (Ondata CSV) + valikuline Zornade live API.
          </li>
          <li>
            <span className="text-foreground">Catasto / ruumiandmed</span> —
            AdE INSPIRE WFS/WMS (tasuta, ilma kommerts-API võtmeta).
          </li>
          <li>
            <span className="text-foreground">Aktiivsed kuulutused</span> —
            Idealista / Immobiliare alertid e-posti suunamise või kleepimise
            kaudu (portaali HTML-i ei kraabita).
          </li>
          <li>
            <span className="text-foreground">Prezzari Regionali</span> —
            piirkondlikud ehitustööde/materjalide piirhinnad eelarve
            skaleerimiseks ja Bonus Ristrutturazioni kontekstiks.
          </li>
        </ol>
        <div className="flex flex-col gap-2 text-sm">
          <a href={DATA_SOURCES.idealista} target="_blank" rel="noreferrer" className="underline underline-offset-4">
            Idealista.it
          </a>
          <a href={DATA_SOURCES.immobiliare} target="_blank" rel="noreferrer" className="underline underline-offset-4">
            Immobiliare.it
          </a>
          <a href={DATA_SOURCES.prezzariAnce} target="_blank" rel="noreferrer" className="underline underline-offset-4">
            Prezzari regionali (ANCE)
          </a>
        </div>
        <p className="text-xs text-muted-foreground">{OMI_DATA_META.attribution}</p>
      </section>

      <Separator />

      <section id="ost" className="ff-panel space-y-4 p-5 sm:p-6">
        <h2 className="font-display text-2xl font-semibold">Ostupakkumine</h2>
        <p>
          Ostupakkumine (90%): <strong>{formatEuro(offer)}</strong>
        </p>
        <div className="space-y-2">
          <Label htmlFor="arv">ARV</Label>
          <Input
            id="arv"
            inputMode="decimal"
            value={arvIsAuto ? String(arvEstimate.arv) : (arvOverride ?? "")}
            onChange={(e) => setArvOverride(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            {arvIsAuto ? "Automaatne: " : "Käsitsi: "}
            {arvEstimate.basis}
            {!arvIsAuto ? (
              <>
                {" · "}
                <button
                  type="button"
                  className="underline underline-offset-2"
                  onClick={() => setArvOverride(null)}
                >
                  taasta arvutus ({formatEuro(arvEstimate.arv)})
                </button>
              </>
            ) : null}
          </p>
        </div>
        <p>
          Kasum (ARV − pakkumine):{" "}
          <strong>{formatEuro(profit ?? 0, true)}</strong>
        </p>
      </section>

      <Separator />

      <section className="ff-panel space-y-4 p-5 sm:p-6">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-semibold">
            Ost, reno ja rahastus
          </h2>
          <p className="text-sm text-muted-foreground">
            DealCheck-stiilis cash needed: kui palju peab laual olema enne
            võtmeid.
          </p>
        </div>

        <dl className="space-y-2 text-sm">
          <Row label="Ostupakkumine" value={formatEuro(offer)} />
          <Row
            label={`Miinus mutuo (${Math.round(ltv * 100)}% LTV)`}
            value={`− ${formatEuro(financed)}`}
          />
          <Row label="Omafinantseering" value={formatEuro(equityDown)} />
          <Row
            label="Sulgemiskulud"
            value={`+ ${formatEuro(effectiveClosingTotal)}`}
          />
          <Row label="Remont (valitud)" value={`+ ${formatEuro(renoTotal)}`} />
          <div className="flex items-baseline justify-between gap-4 border-t border-border pt-2 font-medium">
            <dt>Cash needed kokku</dt>
            <dd className="tabular-nums">{formatEuro(cashIn)}</dd>
          </div>
        </dl>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="ltv">LTV %</Label>
            <Input
              id="ltv"
              inputMode="decimal"
              value={ltvPct}
              onChange={(e) => setLtvPct(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="loan-rate">Intress %</Label>
            <Input
              id="loan-rate"
              inputMode="decimal"
              value={loanRatePct}
              onChange={(e) => setLoanRatePct(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="loan-years">Aastaid</Label>
            <Input
              id="loan-years"
              inputMode="numeric"
              value={loanYears}
              onChange={(e) => setLoanYears(e.target.value)}
            />
          </div>
        </div>

        <dl className="space-y-2 text-sm">
          <Row
            label="Mutuo kuumakse"
            value={formatEuro(loan, true)}
          />
          <Row
            label="ARV"
            value={
              arvValue != null
                ? `${formatEuro(arvValue)} (${Math.round(arvValue / listing.area).toLocaleString("et-EE")} €/m²)`
                : "—"
            }
          />
          <Row
            label="Kasum pärast remonti"
            value={formatEuro(afterReno ?? 0, true)}
          />
        </dl>
        <p className="text-xs text-muted-foreground">
          Remont tuleb all olevast „Remont“ plokist; sulgemiskulud uuenevad
          „Kõik sulgemiskulud“ tööriistast. Cap rate = NOI (üürireserviga) /
          ostupakkumine; CoC = 12 × rahavoog / cash needed.
        </p>
      </section>

      <Separator />

      <div id="kulud" className="scroll-mt-20 space-y-6">
      <PurchaseCostsTool
        defaultPrice={offer}
        defaultLoanPct={Math.round(ltv * 100)}
        loanPct={ltvPct}
        onLoanPctChange={setLtvPct}
        onBreakdownChange={onClosingChange}
      />

      <CapitalGainsTool
        defaultSalePrice={arvValue}
        defaultPurchasePrice={offer}
        defaultDocumentedCosts={closingTotal ?? closing.total}
        defaultYears={3}
      />

      <CatastoCheckTool
        advertisedM2={listing.area}
        catastoUrl={catastoUrl()}
        geoportaleUrl={geoLink}
        wfsBboxUrl={liveMeta.wfsBbox}
      />
      </div>

      <section id="tootlus" className="ff-panel space-y-4 p-5 sm:p-6">
        <h2 className="font-display text-2xl font-semibold">Tootlus</h2>
        <p className="text-sm text-muted-foreground">
          Kuuüür = {formatArea(listing.area)} ×{" "}
          {formatEuro(effectiveRentPerM2, true)}/m² ={" "}
          <strong>{formatEuro(rent, true)}</strong>
          {rentPerM2 <= 0
            ? " (üüri ei antud — kasutatud piirkonna OMI keskpunkti)"
            : ""}
        </p>
        <dl className="space-y-2 text-sm">
          <Row label="Brutotootlus" value={gross != null ? formatPct(gross) : "—"} />
          <Row
            label="Netotootlus"
            value={net != null ? formatPct(net) : "—"}
          />
          <Row
            label="Tasuvusaeg"
            value={payback != null ? `${payback.toLocaleString("et-EE", { maximumFractionDigits: 1 })} a` : "—"}
          />
        </dl>
        <div className="space-y-2 pt-2">
          <Label htmlFor="hooldus">Spese condominiali / hooldus kuus</Label>
          <Input
            id="hooldus"
            inputMode="decimal"
            value={maintenance}
            onChange={(e) => setMaintenance(e.target.value)}
          />
        </div>
        <p className="text-sm">
          Mutuo ({Math.round(ltv * 100)}%, {(loanRate * 100).toLocaleString("et-EE", { maximumFractionDigits: 2 })}%, {years} a):{" "}
          {formatEuro(loan, true)}
        </p>
        <dl className="space-y-2 text-sm">
          <Row label="Rahavoog / kuu" value={formatEuro(flow, true)} />
          <Row label="Cap rate" value={cap != null ? formatPct(cap) : "—"} />
          <Row label="Cash on cash" value={coc != null ? formatPct(coc) : "—"} />
          <Row label="Cash needed" value={formatEuro(cashIn)} />
        </dl>
        <p className="text-xs text-muted-foreground">
          Rahavoog = üür − spese − laenumakse. Netotootlus arvestab sulgemiskulusid{" "}
          {formatPct(effectiveClosingRatio)}
          {closingAllIn != null || closing.total > 0
            ? ` (kokku ${formatEuro(effectiveClosingTotal)}, all-in ${formatEuro(closingAllIn ?? closing.allInCost)})`
            : ""}
          — vt ülal „Kõik sulgemiskulud“ ja „Ost, reno ja rahastus“.
        </p>
      </section>

      <Separator />

      <section className="space-y-3">
        <h2 className="text-lg font-medium">
          Piirkondlikud hinnakirjad (Prezzari Regionali)
        </h2>
        <p className="text-sm text-muted-foreground">{prezzario.note}</p>
        <dl className="space-y-2 text-sm">
          <Row label="Regioon" value={prezzario.region} />
          <Row
            label="Kulukoefitsient"
            value={`×${prezzario.costIndex.toLocaleString("et-EE", { maximumFractionDigits: 2 })}`}
          />
          <Row
            label="Täisremont (töö+materjal)"
            value={`~${prezzario.fullRenoPerM2.toLocaleString("et-EE")} €/m²`}
          />
          <Row
            label="Ainult materjalid (DIY)"
            value={`~${prezzario.materialsPerM2.toLocaleString("et-EE")} €/m²`}
          />
        </dl>
        <div className="flex flex-col gap-2 text-sm">
          <a
            href={prezzario.portalUrl}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            Ava {prezzario.region} Prezzario Regionale
          </a>
          <a
            href={ANCE_PREZZARI_HUB}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            Kõik regioonid (ANCE kataloog)
          </a>
          <a
            href={BONUS_RISTRUTTURAZIONI_INFO}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            Bonus Ristrutturazioni (Agenzia delle Entrate)
          </a>
        </div>
        <p className="text-xs text-muted-foreground">
          Prezzario Regionale delle Opere Pubbliche on ametlik piirhindade
          andmebaas eelarvete ja riiklike remonditoetuste jaoks — Flip Finder
          skaleerib sellega remondi-/materjalimalle, mitte ei asenda arvutust
          üksikute prezzario ridadega.
        </p>
      </section>

      <Separator />

      <section className="space-y-4">
        <h2 className="text-lg font-medium">Materjalide eelarve (DIY)</h2>
        <p className="text-sm text-muted-foreground">{materials.note}</p>
        <p className="text-xs text-muted-foreground">
          Mall {materials.referenceArea} m² → skaleeritud {formatArea(materials.area)}{" "}
          ja {prezzario.region} hinnakirjaga (×
          {materials.scale.toLocaleString("et-EE", { maximumFractionDigits: 2 })}
          ).
        </p>
        <div className="space-y-5">
          {materials.categories.map((cat) => (
            <div key={cat.id} className="space-y-2">
              <h3 className="text-sm font-medium">{cat.title}</h3>
              <ul className="space-y-3">
                {cat.lines.map((line) => (
                  <li key={line.id} className="text-sm">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-medium">{line.title}</span>
                      <span className="shrink-0 tabular-nums">
                        {formatEuro(line.amount)}
                      </span>
                    </div>
                    <p className="text-xs leading-5 text-muted-foreground">
                      {line.detail}
                    </p>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">
                Alamsumma: {formatEuro(cat.subtotal)}
              </p>
            </div>
          ))}
        </div>
        <p>
          Materjalid kokku: <strong>{formatEuro(materials.total)}</strong>
        </p>
        <Button type="button" variant="outline" size="sm" onClick={applyMaterialsToReno}>
          Kasuta seda remondi summana
        </Button>
      </section>

      <Separator />

      <section id="remont" className="ff-panel space-y-4 p-5 sm:p-6">
        <h2 className="font-display text-2xl font-semibold">Remont</h2>
        <ul className="space-y-3">
          {jobs.map((job) => (
            <li key={job.key} className="flex items-start gap-3">
              <Checkbox
                checked={job.enabled}
                onCheckedChange={(c) =>
                  setJobs((all) =>
                    all.map((j) =>
                      j.key === job.key ? { ...j, enabled: Boolean(c) } : j,
                    ),
                  )
                }
                className="mt-1"
              />
              <div className="flex-1 space-y-1">
                <p className="text-sm font-medium">{job.label}</p>
                {job.enabled ? (
                  <Input
                    inputMode="decimal"
                    value={job.amount}
                    onChange={(e) =>
                      setJobs((all) =>
                        all.map((j) =>
                          j.key === job.key
                            ? { ...j, amount: Number(e.target.value) || 0 }
                            : j,
                        ),
                      )
                    }
                  />
                ) : null}
                {job.key === "ristrutturazione" ? (
                  <p className="text-xs text-muted-foreground">
                    Vaikimisi {formatArea(listing.area)} × {renoPerM2} €/m² (
                    {prezzario.region} Prezzario-stiilis täisremont).
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Ei korrutata kogu põrandapinnaga; skaleeritud piirkonna
                    hinnakirjaga.
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
        <p>Valitud tööd: {formatEuro(renoTotal)}</p>
        <p>
          Kasum pärast remonti:{" "}
          <strong>{formatEuro(afterReno ?? 0, true)}</strong>
        </p>
      </section>

      <Separator />

      <section className="ff-panel space-y-3 p-5 sm:p-6">
        <h2 className="font-display text-xl font-semibold">Conservatoria</h2>
        <p className="text-sm text-muted-foreground">
          Omanikku ja hüpoteeki (ipoteca) automaatselt ei loeta. Ava
          registri immobiliari käsitsi.
        </p>
        <a
          href={conservatoriaUrl()}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ variant: "outline" })}
        >
          Ava visure ipotecarie
        </a>
      </section>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

function Kpi({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone?: "go" | "bad";
}) {
  const valueClass =
    tone === "go"
      ? "text-[var(--go)]"
      : tone === "bad"
        ? "text-destructive"
        : "text-foreground";
  return (
    <div className="ff-panel space-y-1 p-3 sm:p-4">
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </p>
      <p
        className={`font-display text-lg font-semibold tracking-tight tabular-nums sm:text-xl ${valueClass}`}
      >
        {value}
      </p>
      <p className="text-[0.7rem] leading-4 text-muted-foreground">{hint}</p>
    </div>
  );
}
