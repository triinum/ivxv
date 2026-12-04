"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { EmailMessage, Listing } from "@flip-finder/shared";
import { publicInboxUrl } from "@/lib/services";
import { UserEmailSetup } from "@/components/user-email-setup";
import { MorningAlertsSetup } from "@/components/morning-alerts-setup";

type Config = {
  inboundEmail: string;
  smtpPort: number | null;
  imapConfigured?: boolean;
  demoAddress?: boolean;
  sampleData?: boolean;
};

export function InboxView() {
  const router = useRouter();
  const [messages, setMessages] = useState<EmailMessage[]>([]);
  const [config, setConfig] = useState<Config | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [selected, setSelected] = useState<EmailMessage | null>(null);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [pasteBusy, setPasteBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [msgRes, cfgRes] = await Promise.all([
        fetch(publicInboxUrl("/messages")),
        fetch(publicInboxUrl("/config")),
      ]);
      const msgData = (await msgRes.json()) as {
        messages?: EmailMessage[];
        error?: string;
      };
      const cfgData = (await cfgRes.json()) as Config & { error?: string };
      if (!msgRes.ok) throw new Error(msgData.error || "Postkasti ei saanud.");
      if (!cfgRes.ok) throw new Error(cfgData.error || "Seaded puuduvad.");
      setMessages(msgData.messages ?? []);
      setConfig(cfgData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Postkasti ei saanud.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function syncMailbox() {
    setSyncing(true);
    setError(null);
    try {
      const res = await fetch(publicInboxUrl("/sync-imap"), { method: "POST" });
      const data = (await res.json()) as {
        imported?: number;
        skipped?: number;
        scanned?: number;
        email?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Sünkroon ebaõnnestus.");
      setBanner(
        `Sünkroonitud${data.email ? ` (${data.email})` : ""}: ${data.imported ?? 0} kuulutust, ${data.skipped ?? 0} vahele (skaneeritud ${data.scanned ?? 0}).`,
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sünkroon ebaõnnestus.");
    } finally {
      setSyncing(false);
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
      await refresh();
      router.push(
        `/objekt/${encodeURIComponent(data.listing.id)}?rent=0`,
      );
    } catch {
      setPasteError("Kuulutust ei õnnestunud lisada.");
    } finally {
      setPasteBusy(false);
    }
  }

  async function copyAddress() {
    const value = userEmail || config?.inboundEmail;
    if (!value) return;
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const alertEmail = userEmail || config?.inboundEmail || null;

  return (
    <div className="ff-shell ff-rise flex min-h-full w-full max-w-3xl flex-col gap-8 py-10 sm:py-14">
      <p>
        <Link
          href="/"
          className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          ← Tagasi
        </Link>
      </p>

      <header className="ff-panel space-y-3 p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Flip Finder · Italia · Postkast
        </p>
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          Sinu teavitused
        </h1>
        <p className="max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
          Registreeri oma e-post, sea Idealista.it alert sellele aadressile ja
          too kuulutused siia sünkrooni või kleepimisega.
        </p>
      </header>

      <UserEmailSetup onEmailChange={setUserEmail} />

      <MorningAlertsSetup />

      {banner ? (
        <p className="rounded-md bg-muted px-3 py-2 text-sm">{banner}</p>
      ) : null}

      {config ? (
        <section className="space-y-5 border-y py-6">
          <div className="space-y-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              1. Idealista alerti aadress
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <code className="rounded bg-muted px-3 py-2 text-sm">
                {alertEmail ?? "—"}
              </code>
              <Button
                type="button"
                size="sm"
                onClick={() => void copyAddress()}
                disabled={!alertEmail}
              >
                {copied ? "Kopeeritud" : "Kopeeri"}
              </Button>
            </div>
            {userEmail ? (
              <p className="text-xs text-muted-foreground">
                Kasutad oma salvestatud e-posti. Idealista.it → alert → kleebi
                see aadress.
              </p>
            ) : config.demoAddress ? (
              <p className="text-sm text-amber-800">
                Ülal pole veel sinu e-posti. Lisa see registreerimise vormis —
                või sea adminina{" "}
                <code className="text-xs">INBOUND_EMAIL</code> + IMAP saladused.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Serveri vaikimisi aadress. Soovitame registreerida oma e-posti
                ülal, et alert läheks otse sulle.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              2. Too kuulutused Flip Finderisse
            </p>
            <p className="text-sm text-muted-foreground">
              Kui kirjad on sinu postkastis, sünkroni IMAP-iga või kleebi ühe
              kuulutuse tekst.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                type="button"
                size="sm"
                disabled={syncing || !config.imapConfigured}
                onClick={() => void syncMailbox()}
              >
                {syncing ? "Sünkroniseerin…" : "Sünkroni postkast"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setPasteError(null);
                  setPasteOpen(true);
                }}
              >
                Kleebi kuulutuse tekst
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => void refresh()}
              >
                Värskenda
              </Button>
            </div>
            {!config.imapConfigured ? (
              <p className="text-xs text-muted-foreground">
                Automaatne sünkroon vajab Gmail IMAP saladusi (host, user, app
                password). Seni töötab kleepimine alati.
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      {loading ? (
        <p className="text-sm text-muted-foreground">Laen postkasti…</p>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {!loading && messages.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Postkast on tühi. Sea alert ülalolevale aadressile ja sünkroni, või
          kleebi kuulutuse tekst.
        </p>
      ) : null}

      <ul className="divide-y">
        {messages.map((msg) => (
          <li key={msg.id}>
            <button
              type="button"
              className="flex w-full flex-col gap-1 py-4 text-left hover:opacity-80"
              onClick={() => setSelected(msg)}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-medium">{msg.subject}</span>
                <span className="text-xs text-muted-foreground">
                  {new Date(msg.receivedAt).toLocaleString("et-EE")}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">{msg.from}</p>
              <p className="text-xs text-muted-foreground">
                {msg.listingId
                  ? `Parsitud · ${msg.source}`
                  : `Parse ebaõnnestus · ${msg.source}`}
              </p>
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          {selected ? (
            <>
              <DialogHeader>
                <DialogTitle>{selected.subject}</DialogTitle>
                <DialogDescription>
                  {selected.from} → {selected.to}
                </DialogDescription>
              </DialogHeader>
              <pre className="whitespace-pre-wrap rounded bg-muted p-3 text-xs leading-5">
                {selected.text}
              </pre>
              {selected.listingId ? (
                <Link
                  href={`/objekt/${selected.listingId}?rent=0`}
                  className={buttonVariants()}
                >
                  Ava kuulutus
                </Link>
              ) : (
                <p className="text-sm text-destructive">
                  {selected.parseError || "Kuulutust ei parsitud."}
                </p>
              )}
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={pasteOpen} onOpenChange={setPasteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Kleebi kuulutuse tekst</DialogTitle>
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
