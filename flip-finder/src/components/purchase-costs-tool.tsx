"use client";

import { useMemo, useState } from "react";
import {
  acquisitionCosts,
  formatEuro,
  formatPct,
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

export function PurchaseCostsTool({
  defaultPrice,
}: {
  defaultPrice: number;
}) {
  const [price, setPrice] = useState(String(Math.round(defaultPrice)));
  const [profile, setProfile] = useState<PurchaseProfile>("seconda-casa");
  const [agency, setAgency] = useState(true);
  const [loanPct, setLoanPct] = useState("0");
  const [rendita, setRendita] = useState("");

  const breakdown = useMemo(() => {
    const purchasePrice = parseMoney(price);
    const loanShare = Math.min(1, Math.max(0, parseMoney(loanPct) / 100));
    return acquisitionCosts({
      purchasePrice,
      profile,
      includeAgency: agency,
      loanAmount: Math.round(purchasePrice * loanShare),
      cadastralIncome: parseMoney(rendita) || undefined,
    });
  }, [price, profile, agency, loanPct, rendita]);

  return (
    <section className="ff-panel space-y-4 p-5 sm:p-6">
      <div className="space-y-1">
        <h2 className="font-display text-xl font-semibold">
          Ostukulud (Itaalia)
        </h2>
        <p className="text-sm text-muted-foreground">
          Registro, notar, maakler ja laen — kui palju läheb kuulutuse hinnast
          üle. Nagu CasaValidatori ITP, aga Itaalia reeglitega.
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
                odavam kui ostuhinnalt 9%/2%).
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

          <div className="space-y-2">
            <Label htmlFor="pc-loan">Laen ostuhinnast (%)</Label>
            <Input
              id="pc-loan"
              inputMode="decimal"
              value={loanPct}
              onChange={(e) => setLoanPct(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              0 = sularaha. Nt 70 lisab hüpoteegi maksu ja panga kulud.
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/80 via-white to-violet-50/70 p-5 shadow-lg shadow-blue-500/10">
          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-wide text-blue-700/80 uppercase">
              Kokku sulgemiskulud
            </p>
            <p className="font-display text-4xl font-bold tracking-tight ff-gradient-text">
              {formatEuro(breakdown.total)}
            </p>
            <p className="text-sm text-muted-foreground">
              ≈ {formatPct(breakdown.totalPct)} ostuhinnast · all-in{" "}
              <span className="font-medium text-foreground">
                {formatEuro(breakdown.allInCost)}
              </span>
            </p>
            {breakdown.prezzoValoreApplied ? (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                Prezzo-valore sees — registro baas{" "}
                {formatEuro(breakdown.taxBase)}.
              </p>
            ) : null}
            <dl className="space-y-1.5 text-sm">
              {breakdown.lines.map((line) => (
                <div
                  key={line.key}
                  className="flex items-baseline justify-between gap-3 border-b border-border/60 py-1.5 last:border-0"
                >
                  <dt className="text-muted-foreground">{line.label}</dt>
                  <dd className="shrink-0 font-medium">
                    {formatEuro(line.amount)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="text-xs leading-5 text-muted-foreground">
            {breakdown.note}
          </p>
        </div>
      </div>
    </section>
  );
}
