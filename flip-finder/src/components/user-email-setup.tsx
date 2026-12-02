"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "cn";
import {
  clearUserPrefs,
  isValidEmail,
  loadUserPrefs,
  saveUserPrefs,
} from "@/lib/user-prefs";

type MeUser = {
  sub: string;
  email: string;
  name: string;
  provider: "google" | "cursor";
  alertEmail: string;
  simulated?: boolean;
};

type MeResponse = {
  authenticated: boolean;
  user: MeUser | null;
  googleOAuthConfigured: boolean;
  googleLoginUrl: string | null;
};

export function UserEmailSetup({
  onEmailChange,
}: {
  onEmailChange?: (email: string | null) => void;
}) {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [alertEmail, setAlertEmail] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestName, setGuestName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/me", { cache: "no-store" });
      const data = (await res.json()) as MeResponse;
      setMe(data);
      if (data.user) {
        setAlertEmail(data.user.alertEmail || data.user.email);
        onEmailChange?.(data.user.alertEmail || data.user.email);
        clearUserPrefs();
      } else {
        const local = loadUserPrefs();
        if (local) {
          setGuestEmail(local.email);
          setGuestName(local.name ?? "");
          onEmailChange?.(local.email);
        } else {
          onEmailChange?.(null);
        }
      }
    } catch {
      setMe(null);
    } finally {
      setLoading(false);
    }
  }, [onEmailChange]);

  useEffect(() => {
    void refreshMe();
    const params = new URLSearchParams(window.location.search);
    if (params.get("login") === "ok") {
      setBanner("Oled sisse logitud. Idealista alert võib minna sinu Gmailile.");
    } else if (params.get("login") === "error") {
      setBanner(params.get("reason") || "Sisselogimine ebaõnnestus.");
    }
  }, [refreshMe]);

  async function copyEmail(value: string) {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function saveAlert(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    if (!isValidEmail(alertEmail)) {
      setError("Sisesta korrektne e-posti aadress.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/me", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alertEmail }),
      });
      const data = (await res.json()) as { error?: string; user?: MeUser };
      if (!res.ok) {
        setError(data.error || "Salvestamine ebaõnnestus.");
        return;
      }
      if (data.user) {
        setAlertEmail(data.user.alertEmail);
        onEmailChange?.(data.user.alertEmail);
        setBanner("Alerti aadress salvestatud.");
        await refreshMe();
      }
    } finally {
      setSaving(false);
    }
  }

  function saveGuest(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    if (!isValidEmail(guestEmail)) {
      setError("Sisesta korrektne e-posti aadress (nt sina@gmail.com).");
      return;
    }
    const saved = saveUserPrefs({ email: guestEmail, name: guestName });
    onEmailChange?.(saved.email);
    setBanner(
      "Salvestatud selles brauseris. Päris sisselogimiseks kasuta Google’i.",
    );
  }

  if (loading) {
    return (
      <section className="ff-panel p-5 text-sm text-muted-foreground sm:p-6">
        Kontrollin sisselogimist…
      </section>
    );
  }

  const user = me?.user;

  if (user) {
    return (
      <section className="ff-panel space-y-4 p-5 sm:p-6">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Sisse logitud
          </p>
          <h2 className="font-display text-xl font-semibold tracking-tight">
            {user.name || user.email}
          </h2>
          <p className="text-sm text-muted-foreground">
            {user.provider === "google" ? "Google" : "Cursor"} · {user.email}
            {user.simulated ? " (lokaalne simuleeritud kasutaja)" : ""}
          </p>
        </div>

        {banner ? (
          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
            {banner}
          </p>
        ) : null}

        <form onSubmit={saveAlert} className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="alert-email">Idealista / Immobiliare alerti e-post</Label>
            <Input
              id="alert-email"
              type="email"
              value={alertEmail}
              onChange={(e) => setAlertEmail(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Tavaliselt sama mis login — sinna saadad Itaalia kuulutuste
              teavitused.
            </p>
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? "Salvestan…" : "Salvesta alerti aadress"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void copyEmail(alertEmail)}
            >
              {copied ? "Kopeeritud" : "Kopeeri Idealista alerti"}
            </Button>
            <a
              href="/api/auth/logout"
              className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
            >
              Logi välja
            </a>
          </div>
        </form>

        <ol className="list-decimal space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
          <li>
            Idealista.it → alert → kleebi{" "}
            <strong className="text-foreground">{alertEmail}</strong>
          </li>
          <li>Sama aadress Immobiliare.it alertidele</li>
          <li>Too kuulutused sisse sünkrooni või kleepimisega allpool</li>
        </ol>
      </section>
    );
  }

  return (
    <section className="ff-panel space-y-4 p-5 sm:p-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Sisselogimine
        </p>
        <h2 className="font-display text-xl font-semibold tracking-tight">
          Logi sisse oma e-postiga
        </h2>
        <p className="text-sm text-muted-foreground">
          Google’iga sisselogimine salvestab sinu kontot serveris — alerti
          aadress liigub kaasa üle seadmete.
        </p>
      </div>

      {banner ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          {banner}
        </p>
      ) : null}

      <a
        href={me?.googleLoginUrl || "/api/oauth/google/start"}
        className={cn(
          buttonVariants({ size: "lg" }),
          "ff-gradient-btn h-12 w-full rounded-xl font-semibold hover:bg-transparent sm:w-auto sm:px-6",
        )}
      >
        Jätka Google’iga →
      </a>
      {!me?.googleOAuthConfigured ? (
        <p className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
          Google sisselogimine vajab saladusi (
          <code className="text-xs">GOOGLE_CLIENT_ID</code>,{" "}
          <code className="text-xs">GOOGLE_CLIENT_SECRET</code>,{" "}
          <code className="text-xs">SESSION_SECRET</code>) ja lubatud e-poste (
          <code className="text-xs">AUTH_ALLOWED_EMAILS</code>). Nupp viib
          veateateni, kuni need on seatud — seniks saad e-posti salvestada
          allpool brauserisse.
        </p>
      ) : null}

      <div className="border-t border-border pt-4">
        <p className="mb-3 text-sm font-medium">Või ainult selles brauseris</p>
        <form onSubmit={saveGuest} className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="ff-name">Nimi (valikuline)</Label>
            <Input
              id="ff-name"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Triinu"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ff-email">E-post</Label>
            <Input
              id="ff-email"
              type="email"
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
              placeholder="sina@gmail.com"
              required
            />
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button type="submit" variant="outline" size="sm">
            Salvesta brauserisse
          </Button>
        </form>
      </div>
    </section>
  );
}
