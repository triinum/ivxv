"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  catastoUrl,
  conservatoriaUrl,
  geoportaleCatastoUrl,
  matchRegion,
  parseWish,
  type OmiBand,
} from "@flip-finder/shared";

type LookupResponse = {
  openBand?: OmiBand;
  liveBand?: OmiBand | null;
  live?: {
    parcelId?: number;
    city?: string;
    region?: string;
    zone?: string;
    lat?: number;
    lng?: number;
  } | null;
  zornadeConfigured?: boolean;
  sources?: {
    catastoWfsBbox?: string | null;
    omiOfficial?: string;
    catastoWfsDocs?: string;
  };
  error?: string;
};

/** Spanish CAP is 5 digits; Italian CAP is also 5 digits — flag known ES ranges lightly. */
function looksSpanishCap(raw: string): boolean {
  const cap = raw.trim();
  if (!/^\d{5}$/.test(cap)) return false;
  // Madrid 28xxx, Barcelona 08xxx, Valencia 46xxx — common ES lookups
  return /^(28|08|46|41|29|35|07)\d{3}$/.test(cap);
}

function extractCityHint(text: string): string {
  const wish = parseWish(text);
  if (wish.location) return wish.location;
  const m = text.match(
    /\b(roma|rome|milano|milan|napoli|naples|torino|turin|firenze|florence|genova|genoa|bologna|palermo|catania|venezia|venice|verona|bari|pescara)\b/i,
  );
  return m?.[1] ?? "";
}

export function FreeLookup() {
  const [address, setAddress] = useState("");
  const [cap, setCap] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<LookupResponse | null>(null);

  const spanishCap = looksSpanishCap(cap);
  const regionGuess = useMemo(
    () => matchRegion(`${address} ${cap}`) ?? matchRegion(extractCityHint(address)),
    [address, cap],
  );
  const cityGuess = extractCityHint(address);

  async function lookup(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    setData(null);
    const q = address.trim();
    if (!q) {
      setError("Sisesta aadress või linn Itaalias.");
      return;
    }
    if (spanishCap) {
      setError(
        "See postiindeks tundub Hispaania omast (nt Madrid 28xxx). Flip Finder kasutab Itaalia OMI-d ja Catastot — proovi nt Roma, 00184.",
      );
      return;
    }
    setLoading(true);
    try {
      const params = new URLSearchParams({
        address: q,
        city: cityGuess || q,
      });
      if (regionGuess) params.set("region", regionGuess);
      const res = await fetch(`/api/omi/lookup?${params.toString()}`);
      const json = (await res.json()) as LookupResponse;
      if (!res.ok) throw new Error(json.error || "Otsing ebaõnnestus.");
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Otsing ebaõnnestus.");
    } finally {
      setLoading(false);
    }
  }

  const band = data?.liveBand ?? data?.openBand;
  const geo = geoportaleCatastoUrl(address.trim() || "Italia");

  return (
    <div className="min-h-full">
      <div className="ff-shell space-y-8 py-8 pb-20">
        <nav className="ff-fade-in flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="flex size-9 items-center justify-center rounded-xl ff-gradient-btn text-sm font-bold shadow-lg shadow-violet-500/25"
            >
              FF
            </span>
            <span className="font-display text-lg font-bold tracking-tight">
              Flip Finder
            </span>
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <Link
              href="/"
              className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Avaleht
            </Link>
            <Link
              href="/postkast"
              className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Postkast
            </Link>
          </div>
        </nav>

        <header className="ff-rise mx-auto max-w-2xl space-y-3 text-center">
          <span className="ff-badge-pill border border-emerald-200 bg-emerald-50 text-emerald-800">
            Itaalia · OMI + Catasto (mitte Hispaania)
          </span>
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Otsi objekti{" "}
            <span className="ff-gradient-text">tasuta</span>
          </h1>
          <p className="text-base leading-7 text-muted-foreground">
            Sisesta Itaalia aadress või linn — näitame OMI hinnavahemikku ja
            lingid Agenzia Entrate Catastosse. See ei ole CasaValidatori
            Hispaania Catastro.
          </p>
        </header>

        <form
          onSubmit={lookup}
          className="ff-panel mx-auto max-w-2xl space-y-4 p-5 sm:p-6"
        >
          <div className="space-y-2">
            <Label htmlFor="lookup-address">Aadress või linn (Itaalia)</Label>
            <Input
              id="lookup-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="nt Via del Corso 1, Roma või Pescara"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lookup-cap">CAP (valikuline, Itaalia)</Label>
            <Input
              id="lookup-cap"
              value={cap}
              onChange={(e) => setCap(e.target.value)}
              placeholder="nt 00184 — mitte Hispaania 28013"
            />
            {spanishCap ? (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                See CAP tundub Hispaania oma. Meie allikas on Itaalia.
              </p>
            ) : null}
          </div>
          <Button
            type="submit"
            size="lg"
            className="ff-gradient-btn h-12 w-full rounded-xl font-semibold shadow-lg shadow-violet-500/25 hover:bg-transparent"
            disabled={loading}
          >
            {loading ? "Otsin…" : "Otsi tasuta →"}
          </Button>
          {error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : null}
        </form>

        {band ? (
          <div className="ff-rise mx-auto grid max-w-2xl gap-4">
            <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">
              Allikas: <strong>Itaalia</strong> OMI
              {band.city ? ` · ${band.city}` : ""}
              {band.region ? ` · ${band.region}` : regionGuess ? ` · ${regionGuess}` : ""}
              {data?.live?.zone ? ` · tsoon ${data.live.zone}` : ""}. See ei ole
              Hispaania Catastro / Madrid.
            </div>

            <section className="ff-panel space-y-4 p-5 sm:p-6">
              <h2 className="font-display text-lg font-semibold">
                OMI turuvahemik
              </h2>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Müük</dt>
                  <dd className="font-medium">
                    {band.saleMin.toLocaleString("et-EE")}–
                    {band.saleMax.toLocaleString("et-EE")} €/m²
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Üür</dt>
                  <dd className="font-medium">
                    {band.rentMin.toLocaleString("et-EE", {
                      maximumFractionDigits: 1,
                    })}
                    –
                    {band.rentMax.toLocaleString("et-EE", {
                      maximumFractionDigits: 1,
                    })}{" "}
                    €/m²/kuu
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Andmeallikas</dt>
                  <dd className="font-medium">
                    {band.source === "zornade"
                      ? "Zornade (elav OMI)"
                      : band.source === "omi-open-data"
                        ? "OMI open data"
                        : "Hinnang"}
                  </dd>
                </div>
                {data?.live?.parcelId != null ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Viide</dt>
                    <dd className="font-medium">parcel {data.live.parcelId}</dd>
                  </div>
                ) : null}
              </dl>
              <p className="text-xs text-muted-foreground">{band.note}</p>
            </section>

            <section className="ff-panel space-y-3 p-5 sm:p-6">
              <h2 className="font-display text-lg font-semibold">
                Itaalia Catasto / registrid
              </h2>
              <p className="text-sm text-muted-foreground">
                Visura ja kaart tulevad Agenzia Entratest — mitte Hispaania Sede
                Electrónica del Catastro.
              </p>
              <ul className="space-y-2 text-sm">
                <li>
                  <a
                    href={catastoUrl()}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Visura catastale (Agenzia Entrate)
                  </a>
                </li>
                <li>
                  <a
                    href={geo}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Geoportale Catasto otsing
                  </a>
                </li>
                <li>
                  <a
                    href={conservatoriaUrl()}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Conservatoria (koormised / hüpoteegid)
                  </a>
                </li>
                {data?.sources?.catastoWfsBbox ? (
                  <li>
                    <a
                      href={data.sources.catastoWfsBbox}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-primary underline-offset-4 hover:underline"
                    >
                      WFS ümbrus (INSPIRE)
                    </a>
                  </li>
                ) : null}
              </ul>
            </section>

            <p className="text-center text-sm text-muted-foreground">
              Tahad neto, sulgemiskulud ja mentori juttu?{" "}
              <Link href="/" className="font-medium text-primary underline-offset-4 hover:underline">
                Mine avalehele
              </Link>{" "}
              või kleebi Idealista kuulutus.
            </p>
          </div>
        ) : null}

        {!band && !loading ? (
          <p className="mx-auto max-w-xl text-center text-xs text-muted-foreground">
            Näide: „Via Nazionale 10, Roma“ või „Pescara“. Hispaania aadresse
            (Madrid, CAP 28013) me siin ei lahenda.
          </p>
        ) : null}
      </div>
    </div>
  );
}
