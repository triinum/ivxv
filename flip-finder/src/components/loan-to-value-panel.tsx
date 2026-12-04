"use client";

import {
  formatEuro,
  formatPct,
  LOAN_LTV,
  LOAN_RATE,
  LOAN_YEARS,
} from "@flip-finder/shared";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border/70 py-1.5 text-sm last:border-b-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="tabular-nums font-medium text-foreground">{value}</span>
    </div>
  );
}

export function LoanToValuePanel({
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
}) {
  const ringPct = Math.max(0, Math.min(100, Math.round(ltv * 100)));
  const equityPct = purchasePrice > 0 ? equityDown / purchasePrice : 0;
  const ltvVsArv =
    arv != null && arv > 0 ? financed / arv : null;
  const tone =
    ltv > 0.8 ? "text-destructive" : ltv > 0.7 ? "text-amber-800" : "text-[var(--go)]";
  const ringColor =
    ltv > 0.8 ? "#dc2626" : ltv > 0.7 ? "#d97706" : "#0d9488";

  return (
    <section id="ltv" className="ff-panel space-y-5 p-5 sm:p-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Financing
        </p>
        <h2 className="font-display text-2xl font-semibold tracking-tight">
          Loan to Value (LTV)
        </h2>
        <p className="text-sm text-muted-foreground">
          Mutuo ostupakkumise pealt:{" "}
          <span className="font-medium text-foreground">
            LTV = laen / ostuhind
          </span>
          . Itaalia teise kodu / investori tüüpiline lagi ~70%.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="ltv-panel">LTV %</Label>
              <Input
                id="ltv-panel"
                inputMode="decimal"
                value={ltvPct}
                onChange={(e) => onLtvPctChange(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Vaikimisi {Math.round(LOAN_LTV * 100)}%
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ltv-rate">Intress %</Label>
              <Input
                id="ltv-rate"
                inputMode="decimal"
                value={loanRatePct}
                onChange={(e) => onLoanRatePctChange(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Vaikimisi {Math.round(LOAN_RATE * 10000) / 100}%
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ltv-years">Aastaid</Label>
              <Input
                id="ltv-years"
                inputMode="numeric"
                value={loanYears}
                onChange={(e) => onLoanYearsChange(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Vaikimisi {LOAN_YEARS} a
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-muted/30 px-4 py-3">
            <Meta label="Ostupakkumine (baas)" value={formatEuro(purchasePrice)} />
            <Meta label={`Mutuo (${formatPct(ltv)} LTV)`} value={formatEuro(financed)} />
            <Meta
              label={`Omafinantseering (${formatPct(equityPct)})`}
              value={formatEuro(equityDown)}
            />
            <Meta
              label="Kuumakse"
              value={formatEuro(monthlyPayment, true)}
            />
            {ltvVsArv != null ? (
              <Meta
                label="Laen / ARV"
                value={formatPct(ltvVsArv)}
              />
            ) : null}
          </div>
        </div>

        <aside className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-muted/40 p-4 text-center">
          <div
            className="relative grid h-[7.5rem] w-[7.5rem] place-items-center rounded-full"
            style={{
              background: `conic-gradient(${ringColor} 0 ${ringPct}%, #e2e8f0 ${ringPct}% 100%)`,
            }}
            aria-hidden
          >
            <div className="grid h-[5.4rem] w-[5.4rem] place-items-center rounded-full bg-white">
              <span className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted-foreground">
                LTV
              </span>
              <span className={`font-display text-2xl font-bold tabular-nums ${tone}`}>
                {formatPct(ltv)}
              </span>
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Laen vs oma
            </p>
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold tabular-nums text-foreground">
                {formatEuro(financed)}
              </span>{" "}
              mutuo ·{" "}
              <span className="font-semibold tabular-nums text-foreground">
                {formatEuro(equityDown)}
              </span>{" "}
              oma
            </p>
            <p className="text-xs text-muted-foreground">
              {loanRate > 0
                ? `${(loanRate * 100).toLocaleString("et-EE", { maximumFractionDigits: 2 })}% · ${years} a`
                : `${years} a`}
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
