"use client";

import { useMemo, useState } from "react";
import {
  MAO_ARV_RATIO,
  RENO_INTENSITY_OPTIONS,
  formatEuro,
  formatPct,
  maximumAllowableOffer,
  maoVsAsking,
  renoCostForIntensity,
  type RenoIntensity,
} from "@flip-finder/shared";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function MaoDealAnalyzer({
  arv,
  area,
  askingPrice,
  region,
  defaultIntensity = "major",
}: {
  arv: number;
  area: number;
  askingPrice: number;
  region?: string | null;
  defaultIntensity?: RenoIntensity;
}) {
  const [intensity, setIntensity] = useState<RenoIntensity>(defaultIntensity);
  const [profitRaw, setProfitRaw] = useState("15000");
  const [renoOverride, setRenoOverride] = useState<string | null>(null);

  const desiredProfit = Math.max(
    0,
    Number(profitRaw.replace(",", ".")) || 0,
  );

  const autoReno = useMemo(
    () => renoCostForIntensity({ area, intensity, region }),
    [area, intensity, region],
  );

  const renoTotal =
    renoOverride != null && renoOverride.trim() !== ""
      ? Math.max(0, Number(renoOverride.replace(",", ".")) || 0)
      : autoReno.total;

  const deal = maximumAllowableOffer({
    arv,
    renovationCost: renoTotal,
    desiredProfit,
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
          Maksimumpakkumine (MAO)
        </h2>
        <p className="text-sm text-muted-foreground">
          Klassikaline 70% reegel:{" "}
          <span className="font-medium text-foreground">
            MAO = ARV × {formatPct(MAO_ARV_RATIO)} − remont − soovitud kasum
          </span>
          . Näitab, millise hinnaga flip jääb plussi.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_240px]">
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
                  renoOverride != null
                    ? renoOverride
                    : String(autoReno.total)
                }
                onChange={(e) => setRenoOverride(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Vaikimisi Prezzari{" "}
                {autoReno.fullPerM2.toLocaleString("et-EE")} €/m² × intensiivsus
                {renoOverride != null ? (
                  <>
                    {" · "}
                    <button
                      type="button"
                      className="underline underline-offset-2"
                      onClick={() => setRenoOverride(null)}
                    >
                      taasta automaatika
                    </button>
                  </>
                ) : null}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mao-profit">Soovitud kasum / vahendustasu (€)</Label>
              <Input
                id="mao-profit"
                inputMode="decimal"
                value={profitRaw}
                onChange={(e) => setProfitRaw(e.target.value)}
              />
            </div>
          </div>
        </div>

        <aside className="space-y-3 rounded-xl border border-border bg-muted/40 p-4">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Maximum Allowable Offer
          </p>
          <p className={`font-display text-4xl font-bold tabular-nums ${maoTone}`}>
            {formatEuro(Math.max(0, deal.mao))}
          </p>
          <p className="text-xs leading-5 text-muted-foreground">
            {formatEuro(arv)} × {formatPct(deal.ratio)} = {formatEuro(deal.arvCap)}
            <br />
            − remont {formatEuro(deal.renovationCost)}
            <br />
            − kasum {formatEuro(deal.desiredProfit)}
          </p>
          <div className="border-t border-border pt-3 text-sm">
            {deal.mao <= 0 ? (
              <p className="text-destructive">
                MAO on ≤ 0 — ARV, remont või kasumieesmärk ei klapi.
              </p>
            ) : vs.overAsking ? (
              <p className="text-[var(--go)]">
                Kuulutus {formatEuro(askingPrice)} on MAO-st allpool (
                {formatEuro(vs.delta, true)}) — pakkumisruumi on.
              </p>
            ) : (
              <p className="text-amber-950">
                Kuulutus on MAO-st {formatEuro(vs.headroom)} kõrgemal — mine alla
                või vähenda reno/kasumit.
              </p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
