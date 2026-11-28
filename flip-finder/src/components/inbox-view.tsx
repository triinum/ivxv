"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { EmailMessage } from "@flip-finder/shared";
import { publicInboxUrl } from "@/lib/services";

type Config = {
  inboundEmail: string;
  smtpPort: number | null;
  imapConfigured: boolean;
  googleOAuthConfigured: boolean;
  googleConnected: boolean;
  googleEmail: string | null;
  sampleData?: boolean;
};

export function InboxView() {
  const searchParams = useSearchParams();
  const [messages, setMessages] = useState<EmailMessage[]>([]);
  const [config, setConfig] = useState<Config | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [selected, setSelected] = useState<EmailMessage | null>(null);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [showExtras, setShowExtras] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [msgRes, cfgRes, oauthRes] = await Promise.all([
        fetch(publicInboxUrl("/messages")),
        fetch(publicInboxUrl("/config")),
        fetch("/api/oauth/status"),
      ]);
      const msgData = (await msgRes.json()) as {
        messages?: EmailMessage[];
        error?: string;
      };
      const cfgData = (await cfgRes.json()) as Config & { error?: string };
      const oauthData = (await oauthRes.json()) as {
        googleOAuthConfigured?: boolean;
      };
      if (!msgRes.ok) throw new Error(msgData.error || "Postkasti ei saanud.");
      if (!cfgRes.ok) throw new Error(cfgData.error || "Seaded puuduvad.");
      setMessages(msgData.messages ?? []);
      setConfig({
        ...cfgData,
        googleOAuthConfigured: Boolean(
          oauthData.googleOAuthConfigured || cfgData.googleOAuthConfigured,
        ),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Postkasti ei saanud.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const gmail = searchParams.get("gmail");
    if (gmail === "connected") {
      const email = searchParams.get("email");
      setBanner(
        email
          ? `Gmail ühendatud: ${email}. Võid nüüd sünkroonida.`
          : "Gmail ühendatud. Võid nüüd sünkroonida.",
      );
      setShowExtras(true);
      void refresh();
    } else if (gmail === "error") {
      setBanner(
        searchParams.get("reason") ||
          "Gmaili ühendamine ebaõnnestus. Proovi uuesti.",
      );
      setShowExtras(true);
    }
  }, [searchParams, refresh]);

  async function syncImap() {
    setSyncing(true);
    setError(null);
    try {
      const res = await fetch(publicInboxUrl("/sync-imap"), { method: "POST" });
      const data = (await res.json()) as {
        imported?: number;
        skipped?: number;
        method?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "IMAP sünkroon ebaõnnestus.");
      setBanner(
        `Sünkroonitud (${data.method === "oauth" ? "Gmail OAuth" : "IMAP"}): ${data.imported ?? 0} kuulutust, ${data.skipped ?? 0} vahele.`,
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "IMAP sünkroon ebaõnnestus.");
    } finally {
      setSyncing(false);
    }
  }

  async function disconnectGoogle() {
    setError(null);
    const res = await fetch(publicInboxUrl("/oauth/google/disconnect"), {
      method: "POST",
    });
    if (!res.ok) {
      setError("Gmaili lahtiühendamine ebaõnnestus.");
      return;
    }
    setBanner("Gmail lahti ühendatud.");
    await refresh();
  }

  async function pasteLetter() {
    setPasteError(null);
    const res = await fetch(publicInboxUrl("/paste"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: pasteText }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setPasteError(data.error ?? "Kirja ei õnnestunud lisada.");
      return;
    }
    setPasteOpen(false);
    setPasteText("");
    await refresh();
  }

  async function copyAddress() {
    if (!config?.inboundEmail) return;
    await navigator.clipboard.writeText(config.inboundEmail);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col gap-8 px-5 py-10 sm:py-16">
      <p>
        <Link
          href="/"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          ← Tagasi
        </Link>
      </p>

      <header className="space-y-3">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
          Postkast
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">E-kirjad</h1>
        <p className="max-w-xl text-sm leading-6 text-muted-foreground">
          Suuna Idealista / Immobiliare alertid Flip Finderi aadressile.
          Salasõnu ega Gmaili õigusi jagama ei pea.
        </p>
      </header>

      {banner ? (
        <p className="rounded-md bg-muted px-3 py-2 text-sm">{banner}</p>
      ) : null}

      {config ? (
        <section className="space-y-5 border-y py-6">
          <div className="space-y-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              1. Kopeeri see aadress
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <code className="rounded bg-muted px-3 py-2 text-sm">
                {config.inboundEmail}
              </code>
              <Button type="button" size="sm" onClick={() => void copyAddress()}>
                {copied ? "Kopeeritud" : "Kopeeri aadress"}
              </Button>
            </div>
            {config.sampleData ? (
              <p className="text-xs text-muted-foreground">
                Eelvaates on näidiskirjad. Tõeline suunamine töötab, kui
                inbox-teenus võtab SMTP-d vastu.
              </p>
            ) : config.smtpPort != null ? (
              <p className="text-xs text-muted-foreground">
                SMTP port {config.smtpPort} (Docker / lokaalne vastuvõtt).
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              2. Suuna alertid siia
            </p>
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
              <li>
                Idealista / Immobiliare: sea otsingu alert e-postile või
                forwardile.
              </li>
              <li>
                Gmailis: loo filter → „Forward it“ → kleebi ülalolev aadress
                (või Settings → Forwarding).
              </li>
              <li>
                Uued teated ilmuvad allpool; otsing filtreerib need
                automaatselt.
              </li>
            </ol>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPasteOpen(true)}
            >
              Kleebi üks kiri
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void refresh()}
            >
              Värskenda
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowExtras((v) => !v)}
            >
              {showExtras ? "Peida muud valikud" : "Muud valikud"}
            </Button>
          </div>

          {showExtras ? (
            <div className="space-y-3 border-t pt-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                Valikuline: Gmail OAuth / IMAP
              </p>
              <p className="text-sm text-muted-foreground">
                Ainult kui tahad sünkroonida olemasolevat postkasti. Forward
                jääb lihtsamaks — õigusi jagada ei ole vaja.
              </p>
              {config.googleConnected ? (
                <p className="text-sm">
                  Ühendatud: <strong>{config.googleEmail}</strong>
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {config.googleOAuthConfigured
                    ? "Gmail pole ühendatud."
                    : "OAuth ootab GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET seadistust."}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {config.googleOAuthConfigured && !config.googleConnected ? (
                  <a
                    href="/api/oauth/google/start"
                    className={buttonVariants({ size: "sm", variant: "outline" })}
                  >
                    Ühenda Gmail
                  </a>
                ) : null}
                {config.googleConnected ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={syncing}
                      onClick={() => void syncImap()}
                    >
                      {syncing ? "Sünkroniseerin…" : "Sünkroni Gmail"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void disconnectGoogle()}
                    >
                      Ühenda lahti
                    </Button>
                  </>
                ) : null}
                {!config.googleConnected && config.imapConfigured ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={syncing}
                    onClick={() => void syncImap()}
                  >
                    {syncing ? "Sünkroniseerin…" : "Sünkroni IMAP"}
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {loading ? (
        <p className="text-sm text-muted-foreground">Laen postkasti…</p>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {!loading && messages.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Postkast on tühi. Suuna Idealista alert ülalolevale aadressile või
          kleebi üks kiri.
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
            <DialogTitle>Kleebi kiri</DialogTitle>
            <DialogDescription>
              Idealista / Immobiliare teate tekst või lühifaktid lingiga.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            rows={8}
            placeholder={
              "Prezzo: 289 000 €\nIndirizzo: Via Tortona 12, Milano\nSuperficie: 58 m²\nLocali: 2\nhttps://www.idealista.it/immobile/3300123/"
            }
          />
          {pasteError ? (
            <p className="text-sm text-destructive">{pasteError}</p>
          ) : null}
          <Button type="button" onClick={() => void pasteLetter()}>
            Lisa postkasti
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
