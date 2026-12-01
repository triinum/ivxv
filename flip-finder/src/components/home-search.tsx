"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  WISH_PRESETS,
  applyWishPreset,
  formatArea,
  formatEuro,
  formatPct,
  formatRooms,
  parseWish,
  rankListingsByProfit,
  wishSummary,
} from "@flip-finder/shared";
import type { Listing, Wish, WishPresetId } from "@flip-finder/shared";
import { publicInboxUrl } from "@/lib/services";

const PLACEHOLDER =
  "Leia Abruzzos odav pind, mida renoveerida";

const EXAMPLES = [
  "Leia Abruzzos odav pind, mida renoveerida",
  "Milano, kuni 300 000 €, vähemalt 50 m², 2–3 tuba",
  "Sicilia odav da ristrutturare",
  "Pescara, kuni 80 000 €, renoveerimiseks",
];

type ListingsResponse = {
  wish: Wish;
  listings: Listing[];
  error?: string;
};

function listingPortalLabel(url: string): string {
  if (/immobiliare\.it/i.test(url)) return "Immobiliare";
  if (/idealista\.it/i.test(url)) return "Idealista";
  return "Kuulutus";
}

export function HomeSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [wish, setWish] = useState<Wish | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [pasteBusy, setPasteBusy] = useState(false);
  const [saveAlertBusy, setSaveAlertBusy] = useState(false);
  const [saveAlertMsg, setSaveAlertMsg] = useState<string | null>(null);

  const parsed = useMemo(() => parseWish(query), [query]);
  const chips = useMemo(() => wishSummary(parsed), [parsed]);

  const ranked = useMemo(
    () =>
      rankListingsByProfit(listings, {
        rentPerM2: wish?.rentPerM2,
        renovateFocus: wish?.renovate ?? listings.some((l) => l.needsRenovation),
      }),
    [listings, wish?.rentPerM2, wish?.renovate],
  );
  const goodCount = ranked.filter(
    (r) => r.tier === "good" || r.tier === "strong",
  ).length;

  const fetchList = useCallback(async (next: Wish) => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    params.set("q", next.raw);
    if (next.location) params.set("location", next.location);
    if (next.region) params.set("region", next.region);
    if (next.maxPrice != null) params.set("maxPrice", String(next.maxPrice));
    if (next.minArea != null) params.set("minArea", String(next.minArea));
    if (next.roomsMin != null) params.set("roomsMin", String(next.roomsMin));
    if (next.roomsMax != null) params.set("roomsMax", String(next.roomsMax));
    if (next.rentPerM2 != null) params.set("rentPerM2", String(next.rentPerM2));
    if (next.cheap) params.set("cheap", "1");
    if (next.renovate) params.set("renovate", "1");
    try {
      const res = await fetch(publicInboxUrl(`/listings?${params.toString()}`));
      const data = (await res.json()) as ListingsResponse;
      if (!res.ok) throw new Error(data.error || "Nimekirja ei õnnestunud laadida.");
      setWish(data.wish);
      setListings(data.listings);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nimekirja ei õnnestunud laadida.");
      setListings([]);
    } finally {
      setLoading(false);
    }
  }, []);

  function submit(nextQuery?: string) {
    const q = nextQuery ?? query;
    if (nextQuery != null) setQuery(nextQuery);
    const next = parseWish(q);
    setSubmitted(true);
    setShowFilters(false);
    void fetchList(next);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  function applyFilters() {
    if (!wish) return;
    void fetchList({ ...wish, raw: query });
  }

  async function saveSearchForAlerts() {
    setSaveAlertMsg(null);
    setSaveAlertBusy(true);
    try {
      const res = await fetch("/api/me", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wishQuery: query,
          notify: { enabled: true, minTier: "good", emailDigest: true },
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (res.status === 401) {
        setSaveAlertMsg("Logi /postkast lehel sisse, siis saad otsingu teavitusteks salvestada.");
        return;
      }
      if (!res.ok) {
        setSaveAlertMsg(data.error || "Salvestamine ebaõnnestus.");
        return;
      }
      setSaveAlertMsg("Salvestatud — ava /postkast ja luba telefoni teavitus.");
    } catch {
      setSaveAlertMsg("Salvestamine ebaõnnestus.");
    } finally {
      setSaveAlertBusy(false);
    }
  }

  async function pasteListingText() {
    setPasteError(null);
    setPasteBusy(true);
    try {
      const res = await fetch(publicInboxUrl("/paste"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: pasteText }),
      });
      const data = (await res.json()) as {
        error?: string;
        listing?: Listing;
      };
      if (!res.ok || !data.listing) {
        setPasteError(data.error ?? "Kuulutust ei õnnestunud lugeda.");
        return;
      }
      setPasteOpen(false);
      setPasteText("");
      const rent = wish?.rentPerM2 ?? 0;
      router.push(
        `/objekt/${encodeURIComponent(data.listing.id)}?rent=${encodeURIComponent(String(rent))}`,
      );
    } catch {
      setPasteError("Kuulutust ei õnnestunud lisada.");
    } finally {
      setPasteBusy(false);
    }
  }

  return (
    <div className="min-h-full">
      <section className="relative isolate overflow-hidden">
        <div className="ff-shell flex flex-col pb-14 pt-6 sm:pt-8">
          <nav className="ff-fade-in flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden
                className="flex size-9 items-center justify-center rounded-xl ff-gradient-btn text-sm font-bold shadow-lg shadow-violet-500/25"
              >
                FF
              </span>
              <p className="font-display text-lg font-bold tracking-tight sm:text-xl">
                Flip Finder
              </p>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Link
                href="/otsi"
                className="text-muted-foreground underline-offset-4 transition hover:text-foreground hover:underline"
              >
                Tasuta otsing
              </Link>
              <Link
                href="/postkast"
                className="text-muted-foreground underline-offset-4 transition hover:text-foreground hover:underline"
              >
                Registreeri / e-post
              </Link>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="hidden rounded-full border-border bg-white sm:inline-flex"
                onClick={() => {
                  setPasteError(null);
                  setPasteOpen(true);
                }}
              >
                Kleebi kuulutus
              </Button>
            </div>
          </nav>

          <div className="ff-rise mx-auto mt-14 flex w-full max-w-3xl flex-col items-center gap-8 text-center sm:mt-20">
            <header className="space-y-5">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="ff-badge-pill ff-gradient-btn text-white shadow-md shadow-violet-500/20">
                  Ainult Itaalia
                </span>
                <span className="ff-badge-pill border border-blue-200 bg-blue-50 text-blue-700">
                  OMI · Catasto · Idealista.it
                </span>
              </div>
              <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl md:text-[3.4rem]">
                Ära osta Itaalias maja{" "}
                <span className="ff-gradient-text">enne kui numbrid klapivad</span>
              </h1>
              <p className="mx-auto max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
                Idealista.it / Immobiliare kuulutus või soov eesti keeles — OMI,
                Catasto, sulgemiskulud, plusvalenza 26% ja Itaalia ohumärgid
                mentori keeles.
              </p>
            </header>

            <form
              className="ff-panel w-full space-y-4 p-4 text-left sm:p-6"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="wish" className="text-foreground">
                  Mida otsid?
                </Label>
                <Textarea
                  id="wish"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder={PLACEHOLDER}
                  rows={3}
                  className="min-h-[96px] resize-none border-border bg-white text-base text-foreground"
                />
                {query.trim() && chips.length > 0 ? (
                  <ul className="flex flex-wrap gap-2 pt-1">
                    {chips.map((chip) => (
                      <li
                        key={chip}
                        className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700"
                      >
                        {chip}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Nt asukoht + odav + renoveerida — filtrid tuvastatakse
                    automaatselt.
                  </p>
                )}
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                {WISH_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className="rounded-xl border border-border bg-white px-3 py-2 text-left transition hover:border-violet-300"
                    onClick={() => {
                      const applied = applyWishPreset(preset.id as WishPresetId);
                      setQuery(applied.query);
                      submit(applied.query);
                    }}
                  >
                    <span className="block text-sm font-semibold text-foreground">
                      {preset.label}
                    </span>
                    <span className="mt-0.5 block text-[0.7rem] leading-4 text-muted-foreground">
                      {preset.description}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    className="max-w-full truncate rounded-full border border-border bg-white px-3 py-1.5 text-left text-xs text-muted-foreground transition hover:border-violet-300 hover:text-foreground"
                    onClick={() => submit(ex)}
                  >
                    {ex}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1 sm:justify-start">
                <Button
                  type="submit"
                  size="lg"
                  className="ff-gradient-btn h-12 rounded-xl px-6 text-sm font-semibold shadow-lg shadow-violet-500/25 hover:bg-transparent"
                  disabled={loading || !query.trim()}
                >
                  {loading ? "Otsin…" : "Analüüsi kuulutusi →"}
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  className="h-12 rounded-xl border-border bg-white px-5"
                  onClick={() => {
                    setPasteError(null);
                    setPasteOpen(true);
                  }}
                >
                  Kleebi kuulutuse tekst
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  className="h-12 rounded-xl border-border bg-white px-5"
                  disabled={saveAlertBusy || !query.trim()}
                  onClick={() => void saveSearchForAlerts()}
                >
                  {saveAlertBusy ? "Salvestan…" : "Teavita mind hommikuti"}
                </Button>
                <Link
                  href="/otsi"
                  className={buttonVariants({
                    variant: "ghost",
                    size: "lg",
                    className: "h-12 rounded-xl px-4",
                  })}
                >
                  Tasuta OMI / Catasto
                </Link>
              </div>
              <p className="text-center text-xs text-muted-foreground sm:text-left">
                OMI open data · Catasto lingid · plusvalenza 26% · mentori jutt
              </p>
              {saveAlertMsg ? (
                <p className="text-center text-xs text-violet-700 sm:text-left">
                  {saveAlertMsg}{" "}
                  <Link href="/postkast" className="underline underline-offset-2">
                    Ava postkast
                  </Link>
                </p>
              ) : null}
            </form>

            <div className="grid w-full gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  title: "Ostukulud",
                  body: "Registro, notar, maakler + prezzo-valore rendita pealt.",
                  tone: "from-blue-500 to-blue-600 shadow-blue-500/30",
                },
                {
                  title: "Catasto vs m²",
                  body: "Kuulutuse pind vs planimetria — lahknemised enne pakkumist.",
                  tone: "from-violet-500 to-purple-600 shadow-violet-500/30",
                },
                {
                  title: "Plusvalenza",
                  body: "26% asendusmaks müügil — pärand / peamine elukoht / 5 a.",
                  tone: "from-emerald-500 to-emerald-600 shadow-emerald-500/30",
                },
                {
                  title: "Itaalia ohumärgid",
                  body: "Pööning, GPL, APE, likviidsus — mentori keeles lahti.",
                  tone: "from-rose-500 to-pink-600 shadow-rose-500/30",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="ff-panel ff-panel-hover space-y-3 p-4 text-left"
                >
                  <div
                    className={`flex size-11 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-white shadow-lg ${card.tone}`}
                  >
                    {card.title.slice(0, 1)}
                  </div>
                  <p className="font-semibold tracking-tight">{card.title}</p>
                  <p className="text-sm leading-6 text-muted-foreground">
                    {card.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {submitted ? (
        <section className="ff-shell ff-rise -mt-8 space-y-6 pb-20">
          <div className="ff-panel space-y-5 p-5 sm:p-6">
            {wish ? (
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="font-display text-xl font-semibold tracking-tight">
                    Tulemused
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Filtreerin:{" "}
                    <span className="font-medium text-foreground">
                      {wishSummary(wish).join(" · ") || wish.raw}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                  onClick={() => setShowFilters((v) => !v)}
                >
                  Täpsusta parameetreid
                </button>
              </div>
            ) : null}

            {showFilters ? (
              <div className="grid grid-cols-2 gap-3 border-t border-border pt-4 sm:grid-cols-4">
                <FilterField
                  label="Piirkond"
                  value={wish?.region ?? wish?.location ?? ""}
                  onChange={(v) =>
                    setWish((w) => ({
                      ...(w ?? parsed),
                      location: v || undefined,
                      region: v || undefined,
                    }))
                  }
                />
                <FilterField
                  label="Max hind"
                  type="number"
                  value={wish?.maxPrice ?? ""}
                  onChange={(v) =>
                    setWish((w) => ({
                      ...(w ?? parsed),
                      maxPrice: v ? Number(v) : undefined,
                    }))
                  }
                />
                <FilterField
                  label="Min pind"
                  type="number"
                  value={wish?.minArea ?? ""}
                  onChange={(v) =>
                    setWish((w) => ({
                      ...(w ?? parsed),
                      minArea: v ? Number(v) : undefined,
                    }))
                  }
                />
                <FilterField
                  label="Toad"
                  value={roomsDisplay(wish ?? parsed)}
                  onChange={(v) =>
                    setWish((w) => ({ ...(w ?? parsed), ...parseRoomsField(v) }))
                  }
                />
                <FilterField
                  label="Üür €/m²"
                  type="number"
                  value={wish?.rentPerM2 ?? ""}
                  onChange={(v) =>
                    setWish((w) => ({
                      ...(w ?? parsed),
                      rentPerM2: v ? Number(v) : undefined,
                    }))
                  }
                />
                <div className="col-span-2 flex flex-wrap items-end gap-3 sm:col-span-2">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={Boolean(wish?.renovate)}
                      onChange={(e) =>
                        setWish((w) => ({
                          ...(w ?? parsed),
                          renovate: e.target.checked,
                        }))
                      }
                    />
                    Renoveerimiseks
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={Boolean(wish?.cheap)}
                      onChange={(e) =>
                        setWish((w) => ({
                          ...(w ?? parsed),
                          cheap: e.target.checked,
                          maxPrice: e.target.checked
                            ? w?.maxPrice ?? 120000
                            : w?.maxPrice,
                        }))
                      }
                    />
                    Odav
                  </label>
                  <Button type="button" variant="outline" onClick={applyFilters}>
                    Rakenda
                  </Button>
                </div>
              </div>
            ) : null}

            {loading ? (
              <p className="text-sm text-muted-foreground">Otsin postkastist…</p>
            ) : null}
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
            {!loading && !error && listings.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Postkastis ei ole selle sooviga kuulutusi. Proovi teist
                piirkonda, kleebi kuulutus või ava postkast.
              </p>
            ) : null}

            {!loading && ranked.length > 0 ? (
              <div className="space-y-3">
                {goodCount > 0 ? (
                  <p className="text-sm text-[var(--go)]">
                    <span className="font-semibold">{goodCount}</span> kuulutust
                    hea netoga — need on üleval.
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Sortitud netotootluse järgi. Ükski ei ületa veel „hea neto“
                    läve (netotootlus ≥ 6%).
                  </p>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                        <th className="py-3 pr-3 font-semibold">Aadress</th>
                        <th className="py-3 pr-3 font-semibold">Hind</th>
                        <th className="py-3 pr-3 font-semibold">Neto</th>
                        <th className="py-3 pr-3 font-semibold">Aastas</th>
                        <th className="py-3 pr-3 font-semibold">Pind</th>
                        <th className="py-3 font-semibold" />
                      </tr>
                    </thead>
                    <tbody>
                      {ranked.map((row) => {
                        const listing = row.listing;
                        const rentParam = wish?.rentPerM2 ?? row.rentPerM2;
                        const href = `/objekt/${listing.id}?rent=${encodeURIComponent(String(rentParam))}`;
                        const highlight =
                          row.tier === "strong" || row.tier === "good";
                        return (
                          <tr
                            key={listing.id}
                            className={
                              highlight
                                ? "border-b border-[color-mix(in_srgb,var(--go)_25%,transparent)] bg-[color-mix(in_srgb,var(--go)_8%,white)] last:border-0"
                                : "border-b border-border/70 transition hover:bg-secondary/40 last:border-0"
                            }
                          >
                            <td className="py-3.5 pr-3 font-medium">
                              <div className="flex flex-wrap items-center gap-2">
                                <span>{listing.address}</span>
                                {row.badge ? (
                                  <span className="rounded-md bg-[color-mix(in_srgb,var(--go)_14%,white)] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--go)]">
                                    {row.badge}
                                  </span>
                                ) : null}
                              </div>
                              {listing.needsRenovation ? (
                                <span className="mt-1 block text-xs font-normal text-muted-foreground">
                                  da ristrutturare
                                  {row.flipProfit != null
                                    ? ` · flip ${formatEuro(row.flipProfit, true)}`
                                    : ""}
                                </span>
                              ) : null}
                            </td>
                            <td className="py-3.5 pr-3 whitespace-nowrap tabular-nums">
                              {formatEuro(listing.price)}
                            </td>
                            <td className="py-3.5 pr-3 whitespace-nowrap tabular-nums font-semibold">
                              {row.netYield != null
                                ? formatPct(row.netYield)
                                : "—"}
                            </td>
                            <td className="py-3.5 pr-3 whitespace-nowrap tabular-nums text-muted-foreground">
                              {formatEuro(row.netAnnual)}
                            </td>
                            <td className="py-3.5 pr-3 whitespace-nowrap">
                              {formatArea(listing.area)}
                            </td>
                            <td className="py-3.5 text-right">
                              <Link
                                href={href}
                                className={buttonVariants({
                                  size: "sm",
                                  variant: highlight ? "default" : "outline",
                                })}
                              >
                                Analüüsi
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            <button
              type="button"
              className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              onClick={() => {
                setPasteError(null);
                setPasteOpen(true);
              }}
            >
              Kleebi kuulutuse tekst
            </button>
          </div>
        </section>
      ) : null}

      <Dialog open={pasteOpen} onOpenChange={setPasteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-lg">
              Kleebi kuulutuse tekst
            </DialogTitle>
            <DialogDescription>
              Kopeeri Idealista / Immobiliare kuulutusest tekst ja URL — ilma
              e-posti suunamiseta.
            </DialogDescription>
          </DialogHeader>
          <ol className="list-decimal space-y-1 pl-4 text-sm text-muted-foreground">
            <li>Ava kuulutus brauseris.</li>
            <li>
              Kopeeri hind, aadress, pind (m²), tubade arv ja vajadusel „da
              ristrutturare“.
            </li>
            <li>Lisa lõppu kuulutuse URL aadressiribalt.</li>
            <li>Kleebi kõik siia ja vajuta „Analüüsi“.</li>
          </ol>
          <Textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            rows={10}
            placeholder={
              "500 €/month\nVia Fontanella, 26, Avegno\n2 rooms · 100 m²\nda ristrutturare\nhttps://www.idealista.it/immobile/4400101/"
            }
          />
          {pasteError ? (
            <p className="text-sm text-destructive">{pasteError}</p>
          ) : null}
          <Button
            type="button"
            className="h-10 font-semibold"
            disabled={pasteBusy || !pasteText.trim()}
            onClick={() => void pasteListingText()}
          >
            {pasteBusy ? "Loen…" : "Analüüsi"}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function roomsDisplay(wish: Wish): string {
  if (wish.roomsMin == null && wish.roomsMax == null) return "";
  if (wish.roomsMin != null && wish.roomsMax != null && wish.roomsMin !== wish.roomsMax) {
    return `${wish.roomsMin}–${wish.roomsMax}`;
  }
  return String(wish.roomsMin ?? wish.roomsMax ?? "");
}

function parseRoomsField(value: string): Pick<Wish, "roomsMin" | "roomsMax"> {
  const m = value.trim().match(/^(\d+)\s*[–\-]\s*(\d+)$/);
  if (m) return { roomsMin: Number(m[1]), roomsMax: Number(m[2]) };
  if (!value.trim()) return { roomsMin: undefined, roomsMax: undefined };
  const n = Number(value.trim());
  if (!Number.isFinite(n)) return { roomsMin: undefined, roomsMax: undefined };
  return { roomsMin: n, roomsMax: n };
}

function FilterField({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
