"use client";

import { useEffect, useMemo, useState } from "react";
import {
  acquisitionCosts,
  estimateCapitalGainsTax,
  formatEuro,
} from "@flip-finder/shared";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function parseMoney(raw: string): number {
  const n = Number(raw.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

export function CapitalGainsTool({
  defaultSalePrice,
  defaultPurchasePrice,
  defaultDocumentedCosts,
  defaultYears = 3,
}: {
  defaultSalePrice: number;
  defaultPurchasePrice: number;
  defaultDocumentedCosts?: number;
  defaultYears?: number;
}) {
  const suggestedCosts =
    defaultDocumentedCosts ??
    acquisitionCosts({
      purchasePrice: defaultPurchasePrice,
      profile: "seconda-casa",
      includeAgency: true,
      loanAmount: Math.round(defaultPurchasePrice * 0.7),
      includeForeignExtras: true,
    }).total;

  const [sale, setSale] = useState(String(Math.round(defaultSalePrice)));
  const [purchase, setPurchase] = useState(
    String(Math.round(defaultPurchasePrice)),
  );
  const [costs, setCosts] = useState(String(Math.round(suggestedCosts)));
  const [years, setYears] = useState(String(defaultYears));
  const [inherited, setInherited] = useState(false);
  const [mainHome, setMainHome] = useState(false);

  useEffect(() => {
    if (defaultDocumentedCosts != null && Number.isFinite(defaultDocumentedCosts)) {
      setCosts(String(Math.round(defaultDocumentedCosts)));
    }
  }, [defaultDocumentedCosts]);

  const result = useMemo(
    () =>
      estimateCapitalGainsTax({
        salePrice: parseMoney(sale),
        purchasePrice: parseMoney(purchase),
        documentedCosts: parseMoney(costs),
        yearsOwned: parseMoney(years),
        inherited,
        mainHomeMostOfTime: mainHome,
      }),
    [sale, purchase, costs, years, inherited, mainHome],
  );

  const ready =
    parseMoney(sale) > 0 && parseMoney(purchase) > 0 && parseMoney(years) >= 0;

  return (
    <section className="ff-panel space-y-4 p-5 sm:p-6">
      <div className="space-y-1">
        <h2 className="font-display text-xl font-semibold">
          Müügi plusvalenza (Itaalia)
        </h2>
        <p className="text-sm text-muted-foreground">
          Müügihind, ostuhind, kulud ja aastad — kas kasum on maksustatav ja kui
          palju oleks 26% asendusmaks.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="cg-sale">Müügihind</Label>
            <Input
              id="cg-sale"
              inputMode="decimal"
              value={sale}
              onChange={(e) => setSale(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cg-buy">Ostuhind</Label>
            <Input
              id="cg-buy"
              inputMode="decimal"
              value={purchase}
              onChange={(e) => setPurchase(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Ostuakti summa või ehituskulu.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="cg-costs">Dokumenteeritud kulud</Label>
            <Input
              id="cg-costs"
              inputMode="decimal"
              value={costs}
              onChange={(e) => setCosts(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Ostumaksud ja notar, maakler, väärtust tõstnud tööd — arvega.
              Eeltäidetud ostukulude hinnanguga (~
              {formatEuro(suggestedCosts)}).
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="cg-years">Aastaid ostust</Label>
            <Input
              id="cg-years"
              inputMode="decimal"
              value={years}
              onChange={(e) => setYears(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Ostuaktist müügini. Alates 5 aastast on elamu kasum tavaliselt
              maksuvaba.
            </p>
          </div>
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={inherited}
              onChange={(e) => setInherited(e.target.checked)}
            />
            <span>Sain pärandusega (successione)</span>
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={mainHome}
              onChange={(e) => setMainHome(e.target.checked)}
            />
            <span>
              Oli enamiku ajast minu või pereliikme peamine elukoht
            </span>
          </label>
          <p className="text-xs text-muted-foreground">
            Andmed jäävad sinu brauserisse — me ei salvesta neid.
          </p>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50/90 via-white to-blue-50/70 p-5 shadow-lg shadow-violet-500/10">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-wide text-violet-700/80 uppercase">
              Hinnanguline asendusmaks (26%)
            </p>
            <p className="font-display text-4xl font-bold tracking-tight ff-gradient-text">
              {ready ? formatEuro(result.substituteTax) : "—"}
            </p>
            {!ready ? (
              <p className="text-sm text-muted-foreground">
                Sisesta müügihind, ostuhind ja aastad — tulemus uueneb kirjutades.
              </p>
            ) : (
              <div className="space-y-2 text-sm leading-6">
                <p>{result.summaryEt}</p>
                {!result.exempt ? (
                  <dl className="space-y-1 text-muted-foreground">
                    <div className="flex justify-between gap-3">
                      <dt>Maksustatav kasum</dt>
                      <dd>{formatEuro(result.taxableGain)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>Kulubaas (ost + kulud)</dt>
                      <dd>{formatEuro(result.costBasis)}</dd>
                    </div>
                  </dl>
                ) : null}
                <p className="text-xs text-muted-foreground">{result.irpefNote}</p>
              </div>
            )}
          </div>
          <p className="rounded-lg bg-background/80 p-3 text-xs leading-5 text-muted-foreground">
            {result.disclaimerEt}
          </p>
        </div>
      </div>
    </section>
  );
}
