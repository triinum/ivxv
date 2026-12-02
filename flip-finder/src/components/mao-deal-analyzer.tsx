"use client";

import { useMemo, useState } from "react";
import {
  LOAN_LTV,
  RENO_INTENSITY_OPTIONS,
  formatEuro,
  formatPct,
  maximumAllowableOffer,
  maoCostSplitAtPrice,
  maoVsAsking,
  renoCostForIntensity,
  type RenoIntensity,
} from "@flip-finder/shared";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function parseEuroInput(raw: string): number {
  return Math.max(0, Number(raw.replace(",", ".")) || 0);
}

export function MaoDealAnalyzer({
  arv,
  area,
  askingPrice,
  region,
  defaultIntensity = "major",
  ltv = LOAN_LTV,
}: {
  arv: number;
  area: number;
  askingPrice: number;
  region?: string | null;
  defaultIntensity?: RenoIntensity;
  ltv?: number;
}) {
  const [intensity, setIntensity] = useState<RenoIntensity>(defaultIntensity);
  const [profitRaw, setProfitRaw] = useState("15000");
  const [renoOverride, setRenoOverride] = useState<string | null>(null);
  const [txOverride, setTxOverride] = useState<string | null>(null);
  const [finOverride, setFinOverride] = useState<string | null>(null);

  const desiredProfit = parseEuroInput(profitRaw);

  const autoReno = useMemo(
    () => renoCostForIntensity({ area, intensity, region }),
    [area, intensity, region],
  );

  const renoTotal =
    renoOverride != null && renoOverride.trim() !== ""
      ? parseEuroInput(renoOverride)
      : autoReno.total;

  const seedSplit = useMemo(
    () =>
      maoCostSplitAtPrice({
        purchasePrice: askingPrice > 0 ? askingPrice : Math.max(0, arv * 0.7),
        ltv,
        includeAgency: true,
      }),
    [askingPrice, arv, ltv],
  );

  const deal = maximumAllowableOffer({
    arv,
    renovationCost: renoTotal,
    desiredProfit,
    costBasePrice: askingPrice > 0 ? askingPrice : undefined,
    ltv,
    transactionCosts:
      txOverride != null && txOverride.trim() !== ""
        ? parseEuroInput(txOverride)
        : undefined,
    financingCosts:
      finOverride != null && finOverride.trim() !== ""
        ? parseEuroInput(finOverride)
        : undefined,
  });

  const vs = maoVsAsking(deal.mao, askingPrice);
  const maoTone =
    deal.mao <= 0
      ? "text-destructive"
      : vs.overAsking
        ? "text-[var(--go)]"
        : "text-amber-900";

  return (
    <section id="mao" className="ff-panel space-y-5 p-5 sm:p-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Instant Deal Analyzer
        </p>
        <h2 className="font-display text-2xl font-semibold tracking-tight">
          Maksimaalne ostuhind (MAO)
        </h2>
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">
            MAO = ARV − remont − tehingukulud − finantseerimiskulu − soovitud
            netokasum
          </span>
          . Tehingukulud = notar, riigilõiv, maakler (+ registrid).
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Remondi intensiivsus</Label>
            <div className="grid gap-2 sm:grid-cols-3">
              {RENO_INTENSITY_OPTIONS.map((opt) => {
                const selected = intensity === opt.id;
                const cost = renoCostForIntensity({
                  area,
                  intensity: opt.id,
                  region,
                });
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setIntensity(opt.id);
                      setRenoOverride(null);
                    }}
                    className={`rounded-xl border px-3 py-3 text-left transition ${
                      selected
                        ? "border-[var(--go)] bg-[color-mix(in_srgb,var(--go)_10%,white)]"
                        : "border-border bg-background hover:border-violet-300"
                    }`}
                  >
                    <span className="block text-sm font-semibold">{opt.label}</span>
                    <span className="mt-0.5 block text-[0.7rem] leading-4 text-muted-foreground">
                      {opt.hint}
                    </span>
                    <span className="mt-2 block text-xs tabular-nums text-foreground">
                      ~{cost.perM2.toLocaleString("et-EE")} €/m² ·{" "}
                      {formatEuro(cost.total)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="mao-reno">Remondikulu (€)</Label>
              <Input
                id="mao-reno"
                inputMode="decimal"
                value={
                  renoOverride != null ? renoOverride : String(autoReno.total)
                }
                onChange={(e) => setRenoOverride(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Prezzari {autoReno.fullPerM2.toLocaleString("et-EE")} €/m² ×
                intensiivsus
                {renoOverride != null ? (
                  <>
                    {" · "}
                    <button
                      type="button"
                      className="underline underline-offset-2"
                      onClick={() => setRenoOverride(null)}
                    >
                      taasta
                    </button>
                  </>
                ) : null}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mao-profit">Soovitud netokasum (€)</Label>
              <Input
                id="mao-profit"
                inputMode="decimal"
                value={profitRaw}
                onChange={(e) => setProfitRaw(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mao-tx">
                Tehingukulud — notar, riigilõiv, maakler (€)
              </Label>
              <Input
                id="mao-tx"
                inputMode="decimal"
                value={
                  txOverride != null
                    ? txOverride
                    : String(deal.transactionCosts)
                }
                onChange={(e) => setTxOverride(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Maksud {formatEuro(deal.taxesTotal)} · notar{" "}
                {formatEuro(deal.notaryTotal)} · maakler{" "}
                {formatEuro(deal.agencyTotal)}
                {txOverride != null ? (
                  <>
                    {" · "}
                    <button
                      type="button"
                      className="underline underline-offset-2"
                      onClick={() => setTxOverride(null)}
                    >
                      taasta
                    </button>
                  </>
                ) : (
                  <> · LTV {formatPct(ltv)}</>
                )}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mao-fin">Finantseerimiskulu (€)</Label>
              <Input
                id="mao-fin"
                inputMode="decimal"
                value={
                  finOverride != null
                    ? finOverride
                    : String(deal.financingCosts)
                }
                onChange={(e) => setFinOverride(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Hüpoteegi/panga sulgemine (vaikimisi ~{formatEuro(seedSplit.financingCosts)} kuulutuse pealt)
                {finOverride != null ? (
                  <>
                    {" · "}
                    <button
                      type="button"
                      className="underline underline-offset-2"
                      onClick={() => setFinOverride(null)}
                    >
                      taasta
                    </button>
                  </>
                ) : null}
              </p>
            </div>
          </div>
        </div>

        <aside className="space-y-3 rounded-xl border border-border bg-muted/40 p-4">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Maksimaalne ostuhind
          </p>
          <p className={`font-display text-4xl font-bold tabular-nums ${maoTone}`}>
            {formatEuro(Math.max(0, deal.mao))}
          </p>
          <p className="text-xs leading-5 text-muted-foreground tabular-nums">
            ARV {formatEuro(deal.arv)}
            <br />
            − remont {formatEuro(deal.renovationCost)}
            <br />
            − tehing {formatEuro(deal.transactionCosts)}
            <br />
            − finants {formatEuro(deal.financingCosts)}
            <br />
            − netokasum {formatEuro(deal.desiredProfit)}
          </p>
          <div className="border-t border-border pt-3 text-sm">
            {deal.mao <= 0 ? (
              <p className="text-destructive">
                MAO on ≤ 0 — ARV ei kata remonti, kulusid ja kasumieesmärki.
              </p>
            ) : vs.overAsking ? (
              <p className="text-[var(--go)]">
                Kuulutus {formatEuro(askingPrice)} on MAO-st allpool (
                {formatEuro(vs.delta, true)}) — pakkumisruumi on.
              </p>
            ) : (
              <p className="text-amber-950">
                Kuulutus on MAO-st {formatEuro(vs.headroom)} kõrgemal — mine alla
                või vähenda kulusid/kasumit.
              </p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
