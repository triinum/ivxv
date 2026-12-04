"use client";

import { useEffect, useState } from "react";
import {
  formatEuro,
  formatPct,
  type EcbMortgageRates,
  type EcbRateSeries,
} from "@flip-finder/shared";
import { LoanToValuePanel } from "@/components/loan-to-value-panel";
import { buttonVariants } from "@/components/ui/button";

const LENDER_HINTS = [
  {
    name: "Intesa Sanpaolo",
    focus: "Lai fiks- ja variabile võrk; hea prima casa pakettides.",
  },
  {
    name: "UniCredit",
    focus: "Konkurentsivõimeline fiks >10 a; digitaalne taotlus.",
  },
  {
    name: "BPER / Banco BPM",
    focus: "Piirkondlikud tingimused; sageli paindlik LTV teise kodu peale.",
  },
  {
    name: "Crédit Agricole Italia / Credem",
    focus: "Investor / seconda casa — kontrolli spread’i ECB baasi peale.",
  },
];

function RateRow({
  row,
  euroLatest,
  onApply,
  active,
}: {
  row: EcbRateSeries;
  euroLatest: number | null;
  onApply: (ratePct: number) => void;
  active: boolean;
}) {
  const latest = row.latest?.ratePct;
  const prev =
    row.history.length >= 2
      ? row.history[row.history.length - 2]!.ratePct
      : null;
  const delta =
    latest != null && prev != null ? latest - prev : null;

  return (
    <tr className="border-b border-border/70 last:border-0">
      <td className="py-3 pr-3 align-top">
        <p className="font-medium text-foreground">{row.label}</p>
        <p className="text-xs text-muted-foreground">{row.productHint}</p>
      </td>
      <td className="py-3 pr-3 align-top tabular-nums">
        {latest != null ? (
          <>
            <span className="text-lg font-semibold">
              {latest.toLocaleString("et-EE", { maximumFractionDigits: 2 })}%
            </span>
            {delta != null ? (
              <span
                className={`ml-2 text-xs ${
                  delta > 0
                    ? "text-amber-800"
                    : delta < 0
                      ? "text-[var(--go)]"
                      : "text-muted-foreground"
                }`}
              >
                {delta > 0 ? "↑" : delta < 0 ? "↓" : "→"}{" "}
                {Math.abs(delta).toLocaleString("et-EE", {
                  maximumFractionDigits: 2,
                })}
              </span>
            ) : null}
          </>
        ) : (
          "—"
        )}
      </td>
      <td className="py-3 pr-3 align-top tabular-nums text-muted-foreground">
        {euroLatest != null
          ? `${euroLatest.toLocaleString("et-EE", { maximumFractionDigits: 2 })}%`
          : "—"}
      </td>
      <td className="py-3 text-right align-top">
        {latest != null ? (
          <button
            type="button"
            className={buttonVariants({
              size: "sm",
              variant: active ? "default" : "outline",
              className: "h-8",
            })}
            onClick={() => onApply(latest)}
          >
            {active ? "Kasutusel" : "Kasuta"}
          </button>
        ) : null}
      </td>
    </tr>
  );
}

export function FinancingLendersSection({
  purchasePrice,
  financed,
  equityDown,
  ltv,
  loanRate,
  years,
  monthlyPayment,
  ltvPct,
  loanRatePct,
  loanYears,
  onLtvPctChange,
  onLoanRatePctChange,
  onLoanYearsChange,
  arv,
  cashNeeded,
  closingTotal,
  renoTotal,
}: {
  purchasePrice: number;
  financed: number;
  equityDown: number;
  ltv: number;
  loanRate: number;
  years: number;
  monthlyPayment: number;
  ltvPct: string;
  loanRatePct: string;
  loanYears: string;
  onLtvPctChange: (value: string) => void;
  onLoanRatePctChange: (value: string) => void;
  onLoanYearsChange: (value: string) => void;
  arv?: number | null;
  cashNeeded: number;
  closingTotal: number;
  renoTotal: number;
}) {
  const [italy, setItaly] = useState<EcbMortgageRates | null>(null);
  const [euroArea, setEuroArea] = useState<EcbMortgageRates | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/ecb/rates", { cache: "no-store" });
        const data = (await res.json()) as {
          italy?: EcbMortgageRates | null;
          euroArea?: EcbMortgageRates | null;
          error?: string;
        };
        if (!res.ok) throw new Error(data.error || "ECB laadimine ebaõnnestus");
        if (cancelled) return;
        setItaly(data.italy ?? null);
        setEuroArea(data.euroArea ?? null);
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "ECB viga");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const period = italy?.series.find((s) => s.latest)?.latest?.period ?? null;
  const activeRate = Number(loanRatePct.replace(",", ".")) || 0;

  function applyRate(ratePct: number) {
    const rounded = (Math.round(ratePct * 100) / 100).toLocaleString("et-EE", {
      useGrouping: false,
      maximumFractionDigits: 2,
    });
    onLoanRatePctChange(rounded.replace(",", "."));
  }

  const euroByBucket = new Map(
    (euroArea?.series ?? []).map((s) => [s.bucketId, s.latest?.ratePct ?? null]),
  );

  return (
    <div id="rahastus" className="space-y-6">
      <section className="ff-panel space-y-4 p-5 sm:p-6">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Rahastus
          </p>
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            Kes sulle selle rahastaks
          </h2>
          <p className="max-w-3xl text-sm text-muted-foreground">
            ECB MIR intressid Itaalia uutele eluasemelaenudele + sinu LTV /
            mutuo. Pankade tipud on orientiir — lõplik spread sõltub
            sissetulekust, LTV-st ja prima/seconda casa staatusest.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                <th className="py-2 pr-3 font-semibold">Toode / fikseerimine</th>
                <th className="py-2 pr-3 font-semibold">
                  Itaalia{period ? ` · ${period}` : ""}
                </th>
                <th className="py-2 pr-3 font-semibold">Euroala</th>
                <th className="py-2 text-right font-semibold">Mutuosse</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-6 text-muted-foreground">
                    Laen ECB andmeid…
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={4} className="py-6 text-destructive">
                    {error}
                  </td>
                </tr>
              ) : (
                (italy?.series ?? []).map((row) => (
                  <RateRow
                    key={row.bucketId}
                    row={row}
                    euroLatest={euroByBucket.get(row.bucketId) ?? null}
                    onApply={applyRate}
                    active={
                      row.latest != null &&
                      Math.abs(row.latest.ratePct - activeRate) < 0.005
                    }
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-muted-foreground">
          Allikas:{" "}
          <a
            href={italy?.sourceUrl || "https://data.ecb.europa.eu/"}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2"
          >
            ECB Data Portal · MIR
          </a>
          {" · "}
          flow <code className="text-[0.7rem]">MIR</code>
          {italy?.key ? (
            <>
              {" / "}
              <code className="break-all text-[0.7rem]">{italy.key}</code>
            </>
          ) : null}
          . „Kasuta“ paneb määra Loan to Value kalkulaatorisse.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          {LENDER_HINTS.map((bank) => (
            <div
              key={bank.name}
              className="rounded-xl border border-border bg-muted/20 px-3 py-3"
            >
              <p className="text-sm font-semibold">{bank.name}</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {bank.focus}
              </p>
            </div>
          ))}
        </div>
      </section>

      <LoanToValuePanel
        purchasePrice={purchasePrice}
        financed={financed}
        equityDown={equityDown}
        ltv={ltv}
        loanRate={loanRate}
        years={years}
        monthlyPayment={monthlyPayment}
        ltvPct={ltvPct}
        loanRatePct={loanRatePct}
        loanYears={loanYears}
        onLtvPctChange={onLtvPctChange}
        onLoanRatePctChange={onLoanRatePctChange}
        onLoanYearsChange={onLoanYearsChange}
        arv={arv}
      />

      <section className="ff-panel space-y-3 p-5 sm:p-6">
        <h3 className="font-display text-lg font-semibold">
          Rahastuse kokkuvõte
        </h3>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Ostupakkumine</dt>
            <dd className="tabular-nums font-medium">
              {formatEuro(purchasePrice)}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">
              Mutuo ({formatPct(ltv)} LTV)
            </dt>
            <dd className="tabular-nums font-medium">
              {formatEuro(financed)}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Omafinantseering</dt>
            <dd className="tabular-nums font-medium">
              {formatEuro(equityDown)}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Sulgemiskulud</dt>
            <dd className="tabular-nums font-medium">
              + {formatEuro(closingTotal)}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Remont</dt>
            <dd className="tabular-nums font-medium">
              + {formatEuro(renoTotal)}
            </dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-border pt-2 font-semibold">
            <dt>Cash needed</dt>
            <dd className="tabular-nums">{formatEuro(cashNeeded)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">
              Kuumakse @{" "}
              {(loanRate * 100).toLocaleString("et-EE", {
                maximumFractionDigits: 2,
              })}
              %
            </dt>
            <dd className="tabular-nums font-medium">
              {formatEuro(monthlyPayment, true)}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
