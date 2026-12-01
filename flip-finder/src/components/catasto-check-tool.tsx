"use client";

import { useMemo, useState } from "react";
import { checkCatastoArea, formatArea } from "@flip-finder/shared";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CatastoCheckTool({
  advertisedM2,
  catastoUrl,
  geoportaleUrl,
  wfsBboxUrl,
}: {
  advertisedM2: number;
  catastoUrl: string;
  geoportaleUrl: string;
  wfsBboxUrl?: string | null;
}) {
  const [cadastral, setCadastral] = useState("");
  const check = useMemo(
    () =>
      checkCatastoArea({
        advertisedM2,
        cadastralM2: cadastral.trim()
          ? Number(cadastral.replace(",", "."))
          : null,
      }),
    [advertisedM2, cadastral],
  );

  const tone =
    check.verdict === "mismatch"
      ? "border-rose-200 bg-rose-50/80 text-rose-900"
      : check.verdict === "warn"
        ? "border-amber-200 bg-amber-50/80 text-amber-950"
        : check.verdict === "match"
          ? "border-emerald-200 bg-emerald-50/80 text-emerald-900"
          : "border-violet-100 bg-violet-50/70 text-foreground";

  return (
    <section className="ff-panel space-y-4 p-5 sm:p-6">
      <div className="space-y-1">
        <h2 className="font-display text-xl font-semibold">
          Catasto vs kuulutus
        </h2>
        <p className="text-sm text-muted-foreground">
          CasaValidatori moodi pindala kontroll — kas Idealista m² klapib
          ametliku / planimetria pinnaga.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Kuulutuse pind</Label>
            <p className="text-lg font-semibold">{formatArea(advertisedM2)}</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="catasto-m2">Catasto / planimetria m²</Label>
            <Input
              id="catasto-m2"
              inputMode="decimal"
              value={cadastral}
              onChange={(e) => setCadastral(e.target.value)}
              placeholder="Sisesta ametlik pind"
            />
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            <a
              href={catastoUrl}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Agenzia Entrate Catasto
            </a>
            <a
              href={geoportaleUrl}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Geoportale otsing
            </a>
            {wfsBboxUrl ? (
              <a
                href={wfsBboxUrl}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                WFS ümbrus
              </a>
            ) : null}
          </div>
        </div>

        <div className={`space-y-3 rounded-2xl border p-5 ${tone}`}>
          <p className="text-xs font-semibold tracking-wide uppercase opacity-80">
            {check.verdict === "match"
              ? "Klapib"
              : check.verdict === "warn"
                ? "Väike lahknemine"
                : check.verdict === "mismatch"
                  ? "Suur lahknemine"
                  : "Ootan Catasto pinda"}
          </p>
          <p className="text-sm leading-6">{check.summaryEt}</p>
          <p className="text-sm leading-6 opacity-90">{check.tipEt}</p>
          {check.deltaM2 != null ? (
            <p className="text-xs opacity-70">
              Δ {check.deltaM2 > 0 ? "+" : ""}
              {check.deltaM2.toLocaleString("et-EE")} m²
              {check.deltaPct != null
                ? ` (${(check.deltaPct * 100).toLocaleString("et-EE", { maximumFractionDigits: 1 })}%)`
                : ""}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
