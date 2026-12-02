"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "cn";
import {
  WISH_PRESETS,
  applyWishPreset,
  parseWish,
  wishSummary,
  type NotifyMinTier,
  type Wish,
  type WishPresetId,
} from "@flip-finder/shared";

type NotifyPublic = {
  enabled: boolean;
  emailDigest: boolean;
  minTier: NotifyMinTier;
  lastScanAt: string | null;
  pushEnabled: boolean;
  whatsappEnabled?: boolean;
  whatsappTo?: string | null;
};

type MeUser = {
  sub: string;
  email: string;
  wishQuery?: string;
  savedWish?: Wish | null;
  notify?: NotifyPublic;
};

type NotificationItem = {
  id: string;
  listingId: string;
  createdAt: string;
  tier: string;
  title: string;
  body: string;
  url: string;
  pros?: string[];
  cons?: string[];
  read: boolean;
};

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

export function MorningAlertsSetup() {
  const [me, setMe] = useState<MeUser | null>(null);
  const [auth, setAuth] = useState(false);
  const [loading, setLoading] = useState(true);
  const [wishQuery, setWishQuery] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [minTier, setMinTier] = useState<NotifyMinTier>("good");
  const [whatsappEnabled, setWhatsappEnabled] = useState(false);
  const [whatsappTo, setWhatsappTo] = useState("");
  const [twilioReady, setTwilioReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [digestSummary, setDigestSummary] = useState<string | null>(null);

  const chips = useMemo(
    () => wishSummary(parseWish(wishQuery || "")),
    [wishQuery],
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const meRes = await fetch("/api/me", { cache: "no-store" });
      const meData = (await meRes.json()) as {
        authenticated?: boolean;
        user?: MeUser | null;
        twilioWhatsAppConfigured?: boolean;
      };
      setAuth(Boolean(meData.authenticated && meData.user));
      setTwilioReady(Boolean(meData.twilioWhatsAppConfigured));
      if (meData.user) {
        setMe(meData.user);
        setWishQuery(meData.user.wishQuery || meData.user.savedWish?.raw || "");
        setEnabled(Boolean(meData.user.notify?.enabled));
        setMinTier(meData.user.notify?.minTier || "good");
        setWhatsappEnabled(Boolean(meData.user.notify?.whatsappEnabled));
        setWhatsappTo(meData.user.notify?.whatsappTo || "");
        const nRes = await fetch("/api/notifications", { cache: "no-store" });
        if (nRes.ok) {
          const nData = (await nRes.json()) as {
            items?: NotificationItem[];
            lastDigestSummary?: string | null;
          };
          setItems(nData.items ?? []);
          setDigestSummary(nData.lastDigestSummary ?? null);
        }
      } else {
        setMe(null);
        setItems([]);
      }
    } catch {
      setMe(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, [refresh]);

  async function saveWish(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/me", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wishQuery,
          notify: {
            enabled,
            minTier,
            emailDigest: true,
            whatsappEnabled,
            whatsappTo: whatsappTo.trim() || null,
          },
        }),
      });
      const data = (await res.json()) as { error?: string; user?: MeUser };
      if (!res.ok) {
        setError(data.error || "Salvestamine ebaõnnestus.");
        return;
      }
      setMe(data.user ?? null);
      setBanner(
        enabled
          ? whatsappEnabled
            ? "Otsing salvestatud. Hommikune skänn saadab digesti WhatsAppi (ja pushi, kui lubatud)."
            : "Otsing salvestatud. Hommikune skänn teavitab sobivatest kuulutustest."
          : "Otsing salvestatud. Lülita teavitused sisse, kui soovid hommikust skänni.",
      );
      await refresh();
    } finally {
      setSaving(false);
    }
  }

  async function enablePush() {
    setPushBusy(true);
    setError(null);
    try {
      if (!("Notification" in window) || !("serviceWorker" in navigator)) {
        setError("See brauser ei toeta Web Pushi. Lisa äpp Homescreen’ile (PWA).");
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setError("Teavituste luba puudub.");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const vapidRes = await fetch("/api/push/vapid");
      const vapid = (await vapidRes.json()) as { publicKey?: string };
      if (!vapid.publicKey) throw new Error("VAPID võti puudub");
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapid.publicKey),
      });
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: sub.toJSON(),
          enabled: true,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Pushi ei saanud salvestada");
      setEnabled(true);
      setBanner("Telefoni / brauseri teavitused on sees.");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Push ebaõnnestus");
    } finally {
      setPushBusy(false);
    }
  }

  async function runScanNow() {
    setScanning(true);
    setError(null);
    try {
      const res = await fetch("/api/cron/morning-scan?sync=0", {
        method: "POST",
      });
      const data = (await res.json()) as {
        error?: string;
        notificationsCreated?: number;
        usersScanned?: number;
        whatsappSent?: number;
        digests?: Array<{ summary: string; whatsapp?: string }>;
      };
      if (!res.ok) throw new Error(data.error || "Skänn ebaõnnestus");
      const wa = data.whatsappSent
        ? ` · WhatsApp ${data.whatsappSent}`
        : data.digests?.some((d) => d.whatsapp && d.whatsapp !== "sent")
          ? ` · WhatsApp: ${data.digests.find((d) => d.whatsapp && d.whatsapp !== "sent")?.whatsapp}`
          : "";
      setBanner(
        `Skänn valmis: ${data.notificationsCreated ?? 0} uut teavitust (${data.usersScanned ?? 0} kasutajat)${wa}.`,
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Skänn ebaõnnestus");
    } finally {
      setScanning(false);
    }
  }

  async function markRead() {
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark-read" }),
    });
    await refresh();
  }

  if (loading) {
    return (
      <section className="ff-panel p-5 text-sm text-muted-foreground sm:p-6">
        Laen teavituste seadeid…
      </section>
    );
  }

  if (!auth) {
    return (
      <section className="ff-panel space-y-2 p-5 sm:p-6">
        <h2 className="font-display text-xl font-semibold">
          Hommikune skänn telefoni
        </h2>
        <p className="text-sm text-muted-foreground">
          Logi üleval Google’iga sisse, salvesta otsing ja luba teavitused —
          igal hommikul skannitakse Idealista/Immobiliare alertid ja ainult
          sobivad kuulutused jõuavad telefoni.
        </p>
      </section>
    );
  }

  return (
    <section className="ff-panel space-y-5 p-5 sm:p-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Automaatika
        </p>
        <h2 className="font-display text-xl font-semibold tracking-tight">
          Hommikune skänn + telefoni teavitus
        </h2>
        <p className="text-sm text-muted-foreground">
          Portaali alert toob kirjad; Flip Finder filtreerib sinu otsingu järgi
          ja lükkab telefoni ainult head netoga matchid.
        </p>
      </div>

      {banner ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          {banner}
        </p>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <form onSubmit={saveWish} className="space-y-3">
        <div className="space-y-2">
          <Label>Preset (Kurby-stiilis roll)</Label>
          <div className="grid gap-2 sm:grid-cols-3">
            {WISH_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="rounded-xl border border-border bg-background px-3 py-2 text-left transition hover:border-violet-300"
                onClick={() => {
                  const applied = applyWishPreset(preset.id as WishPresetId);
                  setWishQuery(applied.query);
                  setMinTier(applied.minTier);
                  setEnabled(true);
                }}
              >
                <span className="block text-sm font-semibold">{preset.label}</span>
                <span className="mt-0.5 block text-[0.7rem] leading-4 text-muted-foreground">
                  {preset.description}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="wish-query">Salvestatud otsing</Label>
          <Textarea
            id="wish-query"
            value={wishQuery}
            onChange={(e) => setWishQuery(e.target.value)}
            placeholder="Leia Abruzzos odav pind, mida renoveerida"
            rows={3}
          />
          {chips.length ? (
            <p className="text-xs text-muted-foreground">
              Tuvastatud: {chips.join(" · ")}
            </p>
          ) : null}
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
          />
          Hommikune skänn sisse (IMAP + match)
        </label>

        <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-3">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={whatsappEnabled}
              onChange={(e) => setWhatsappEnabled(e.target.checked)}
            />
            Saada digest WhatsAppi (Twilio)
          </label>
          <div className="space-y-2">
            <Label htmlFor="wa-to">WhatsApp number (E.164)</Label>
            <Input
              id="wa-to"
              inputMode="tel"
              placeholder="+3725xxxxxxx"
              value={whatsappTo}
              onChange={(e) => setWhatsappTo(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              {twilioReady
                ? "Twilio on seadistatud. Sandboxis kirjuta enne numbrile join-kood."
                : "Lisa saladused TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM."}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="min-tier">Minimaalne kvaliteet</Label>
          <select
            id="min-tier"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            value={minTier}
            onChange={(e) => setMinTier(e.target.value as NotifyMinTier)}
          >
            <option value="strong">Ainult tugev neto</option>
            <option value="good">Hea või tugev neto</option>
            <option value="ok">Kõik positiivsed matchid</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="sm" disabled={saving || !wishQuery.trim()}>
            {saving ? "Salvestan…" : "Salvesta otsing ja teavitused"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pushBusy}
            onClick={() => void enablePush()}
          >
            {pushBusy
              ? "Luban…"
              : me?.notify?.pushEnabled
                ? "Uuenda telefoni teavitust"
                : "Luba telefoni teavitus"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={scanning}
            onClick={() => void runScanNow()}
          >
            {scanning ? "Skannin…" : "Skanni nüüd"}
          </Button>
        </div>
      </form>

      <p className="text-xs text-muted-foreground">
        Cron:{" "}
        <code className="text-[0.7rem]">
          POST /api/cron/morning-scan
        </code>{" "}
        (Bearer CRON_SECRET). Lisa äpp Homescreen’ile — manifest on{" "}
        <code className="text-[0.7rem]">/manifest.webmanifest</code>.
        {me?.notify?.lastScanAt
          ? ` Viimane skänn: ${new Date(me.notify.lastScanAt).toLocaleString("et-EE")}.`
          : null}
      </p>

      <div className="space-y-3 border-t border-border pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-medium">Hommikune digest</h3>
          {items.length ? (
            <button
              type="button"
              className="text-xs underline underline-offset-2"
              onClick={() => void markRead()}
            >
              Märgi loetuks
            </button>
          ) : null}
        </div>
        {digestSummary ? (
          <p className="text-sm text-muted-foreground">{digestSummary}</p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Veel teavitusi pole — salvesta otsing, lülita skänn sisse ja vajuta
            „Skanni nüüd“ (või oota hommikust croni).
          </p>
        )}
        <ul className="space-y-2">
          {items.slice(0, 12).map((item) => (
            <li key={item.id}>
              <Link
                href={item.url.replace(/^https?:\/\/[^/]+/, "") || item.url}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "h-auto w-full justify-start whitespace-normal px-2 py-2 text-left",
                  !item.read && "bg-muted/60",
                )}
              >
                <span className="block space-y-1">
                  <span className="font-medium">{item.title}</span>
                  <span className="block text-xs text-muted-foreground">
                    {item.body}
                  </span>
                  {item.pros?.length || item.cons?.length ? (
                    <span className="block space-y-0.5 text-[0.7rem] leading-4">
                      {item.pros?.slice(0, 2).map((p) => (
                        <span key={p} className="block text-emerald-800">
                          + {p}
                        </span>
                      ))}
                      {item.cons?.slice(0, 2).map((c) => (
                        <span key={c} className="block text-amber-900">
                          − {c}
                        </span>
                      ))}
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
