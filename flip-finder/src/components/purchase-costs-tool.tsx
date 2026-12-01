"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ACQUISITION_GROUP_LABELS,
  acquisitionCosts,
  formatEuro,
  formatPct,
  type AcquisitionCostGroup,
  type PurchaseProfile,
} from "@flip-finder/shared";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function parseMoney(raw: string): number {
  const n = Number(raw.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

const PROFILES: { id: PurchaseProfile; label: string }[] = [
  { id: "seconda-casa", label: "Teine kodu (eraisikult)" },
  { id: "prima-casa", label: "Prima casa" },
  { id: "da-costruttore", label: "Uusarendus (arendaja / IVA)" },
];

const GROUP_ORDER: AcquisitionCostGroup[] = [
  "taxes",
  "notary",
  "agency",
  "mortgage",
  "other",
];

export function PurchaseCostsTool({
  defaultPrice,
  defaultLoanPct = 70,
  loanPct: loanPctControlled,
  onLoanPctChange,
  onBreakdownChange,
}: {
  defaultPrice: number;
  /** Match analysis mutuo LTV so mortgage closing lines show by default. */
  defaultLoanPct?: number;
  /** Controlled LTV % when analysis financing drives mortgage fees. */
  loanPct?: string;
  onLoanPctChange?: (value: string) => void;
  onBreakdownChange?: (total: number, allIn: number, ratio: number) => void;
}) {
  const [price, setPrice] = useState(String(Math.round(defaultPrice)));
  const [profile, setProfile] = useState<PurchaseProfile>("seconda-casa");
  const [agency, setAgency] = useState(true);
  const [loanPctInternal, setLoanPctInternal] = useState(String(defaultLoanPct));
  const loanPct = loanPctControlled ?? loanPctInternal;
  const setLoanPct = onLoanPctChange ?? setLoanPctInternal;
  const [rendita, setRendita] = useState("");
  const [foreignExtras, setForeignExtras] = useState(true);

  const breakdown = useMemo(() => {
    const purchasePrice = parseMoney(price);
    const loanShare = Math.min(1, Math.max(0, parseMoney(loanPct) / 100));
    return acquisitionCosts({
      purchasePrice,
      profile,
      includeAgency: agency,
      loanAmount: Math.round(purchasePrice * loanShare),
      cadastralIncome: parseMoney(rendita) || undefined,
      includeForeignExtras: foreignExtras,
    });
  }, [price, profile, agency, loanPct, rendita, foreignExtras]);

  useEffect(() => {
    onBreakdownChange?.(
      breakdown.total,
      breakdown.allInCost,
      breakdown.totalPct,
    );
  }, [breakdown.total, breakdown.allInCost, breakdown.totalPct, onBreakdownChange]);

  return (
    <section className="ff-panel space-y-4 p-5 sm:p-6">
      <div className="space-y-1">
        <h2 className="font-display text-xl font-semibold">
          Kõik sulgemiskulud (Italia)
        </h2>
        <p className="text-sm text-muted-foreground">
          Imposta di registro, notar, maakler, mutuo, visura/voltura — Itaalia
          compravendita kulud rida-realt, et all-in ei tuleks üllatusena.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="pc-price">Ostuhind</Label>
            <Input
              id="pc-price"
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Tehingu tüüp</Label>
            <div className="flex flex-col gap-2">
              {PROFILES.map((p) => (
                <label key={p.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="purchase-profile"
                    checked={profile === p.id}
                    onChange={() => setProfile(p.id)}
                  />
                  {p.label}
                </label>
              ))}
            </div>
          </div>

          {profile !== "da-costruttore" ? (
            <div className="space-y-2">
              <Label htmlFor="pc-rendita">Rendita catastale (€ / aastas)</Label>
              <Input
                id="pc-rendita"
                inputMode="decimal"
                value={rendita}
                onChange={(e) => setRendita(e.target.value)}
                placeholder="nt 450"
              />
              <p className="text-xs text-muted-foreground">
                Kui sisestad, arvestame registro prezzo-valore pealt (sageli
                odavam).
              </p>
            </div>
          ) : null}

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={agency}
              onChange={(e) => setAgency(e.target.checked)}
            />
            Ostja maksab maakleritasu (~3% + IVA)
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={foreignExtras}
              onChange={(e) => setForeignExtras(e.target.checked)}
            />
            Välismaalase lisad (tõlked / abi)
          </label>

          <div className="space-y-2">
            <Label htmlFor="pc-loan">Laen ostuhinnast (%)</Label>
            <Input
              id="pc-loan"
              inputMode="decimal"
              value={loanPct}
              onChange={(e) => setLoanPct(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Vaikimisi 70% (nagu mutuo all) — nii tulevad hüpoteegi maks ja
              panga kulud kohe nähtavale. 0 = sularaha.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/80 via-white to-violet-50/70 p-5 shadow-lg shadow-blue-500/10">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-wide text-blue-700/80 uppercase">
              Kokku sulgemiskulud
            </p>
            <p className="font-display text-4xl font-bold tracking-tight ff-gradient-text">
              {formatEuro(breakdown.total)}
            </p>
            <p className="text-sm text-muted-foreground">
              ≈ {formatPct(breakdown.totalPct)} ostuhinnast
            </p>
            <p className="text-base font-semibold">
              All-in: {formatEuro(breakdown.allInCost)}
            </p>
            {breakdown.prezzoValoreApplied ? (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                Prezzo-valore sees — registro baas{" "}
                {formatEuro(breakdown.taxBase)}.
              </p>
            ) : null}
          </div>

          <div className="space-y-4">
            {GROUP_ORDER.map((group) => {
              const groupLines = breakdown.lines.filter((l) => l.group === group);
              if (!groupLines.length) return null;
              return (
                <div key={group} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3 border-b border-border/80 pb-1">
                    <p className="text-xs font-semibold tracking-wide text-foreground uppercase">
                      {ACQUISITION_GROUP_LABELS[group]}
                    </p>
                    <p className="text-sm font-semibold">
                      {formatEuro(breakdown.byGroup[group])}
                    </p>
                  </div>
                  <dl className="space-y-2">
                    {groupLines.map((line) => (
                      <div key={line.key} className="space-y-0.5">
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                          <dt className="text-muted-foreground">{line.label}</dt>
                          <dd className="shrink-0 font-medium">
                            {formatEuro(line.amount)}
                          </dd>
                        </div>
                        <p className="text-[11px] leading-4 text-muted-foreground">
                          {line.note}
                        </p>
                      </div>
                    ))}
                  </dl>
                </div>
              );
            })}
          </div>

          <div className="space-y-1 border-t border-border pt-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">Ostuhind</span>
              <span>{formatEuro(breakdown.purchasePrice)}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">Sulgemiskulud</span>
              <span>{formatEuro(breakdown.total)}</span>
            </div>
            <div className="flex justify-between gap-3 font-semibold">
              <span>All-in kokku</span>
              <span>{formatEuro(breakdown.allInCost)}</span>
            </div>
            {breakdown.loanAmount > 0 ? (
              <p className="pt-1 text-xs text-muted-foreground">
                Laen sulgemisel: {formatEuro(breakdown.loanAmount)}
              </p>
            ) : null}
          </div>

          <p className="text-xs leading-5 text-muted-foreground">
            {breakdown.note}
          </p>
        </div>
      </div>
    </section>
  );
}
