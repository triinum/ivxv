"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  clearUserPrefs,
  isValidEmail,
  loadUserPrefs,
  saveUserPrefs,
  type FlipUserPrefs,
} from "@/lib/user-prefs";

export function UserEmailSetup({
  onEmailChange,
}: {
  onEmailChange?: (email: string | null) => void;
}) {
  const [prefs, setPrefs] = useState<FlipUserPrefs | null>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    const loaded = loadUserPrefs();
    setPrefs(loaded);
    if (loaded) {
      setEmail(loaded.email);
      setName(loaded.name ?? "");
      onEmailChange?.(loaded.email);
    } else {
      setEditing(true);
      onEmailChange?.(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount once
  }, []);

  function register(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    if (!isValidEmail(email)) {
      setError("Sisesta korrektne e-posti aadress (nt sina@gmail.com).");
      return;
    }
    const saved = saveUserPrefs({ email, name });
    setPrefs(saved);
    setEditing(false);
    onEmailChange?.(saved.email);
  }

  async function copyEmail() {
    const value = prefs?.email;
    if (!value) return;
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function logout() {
    clearUserPrefs();
    setPrefs(null);
    setEmail("");
    setName("");
    setEditing(true);
    onEmailChange?.(null);
  }

  if (prefs && !editing) {
    return (
      <section className="ff-panel space-y-4 p-5 sm:p-6">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Sinu konto
          </p>
          <h2 className="font-display text-xl font-semibold tracking-tight">
            {prefs.name ? `Tere, ${prefs.name}` : "Oled salvestatud"}
          </h2>
          <p className="text-sm text-muted-foreground">
            Idealista.it / Immobiliare alert peab minema sellele aadressile —
            Flip Finder ootab sealt Itaalia kuulutusi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <code className="rounded-xl bg-violet-50 px-3 py-2 text-sm font-medium text-violet-900">
            {prefs.email}
          </code>
          <Button type="button" size="sm" onClick={() => void copyEmail()}>
            {copied ? "Kopeeritud" : "Kopeeri Idealista alerti"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setEditing(true)}
          >
            Muuda
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={logout}>
            Eemalda
          </Button>
        </div>

        <ol className="list-decimal space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
          <li>
            Idealista.it → Saved search / alert → kleebi{" "}
            <strong className="text-foreground">{prefs.email}</strong>
          </li>
          <li>Sama Immobiliare.it alertide jaoks, kui kasutad seda portaali</li>
          <li>
            Kui kiri jõuab Gmaili, kas{" "}
            <strong className="text-foreground">Sünkroni postkast</strong>{" "}
            (kui IMAP on seadistatud) või{" "}
            <strong className="text-foreground">Kleebi kuulutuse tekst</strong>
          </li>
        </ol>
      </section>
    );
  }

  return (
    <section className="ff-panel space-y-4 p-5 sm:p-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Registreeri
        </p>
        <h2 className="font-display text-xl font-semibold tracking-tight">
          Pane oma e-post
        </h2>
        <p className="text-sm text-muted-foreground">
          Parooli pole vaja. Salvestame aadressi selles brauseris — selle peale
          sead Idealista.it teavitused.
        </p>
      </div>

      <form onSubmit={register} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="ff-name">Nimi (valikuline)</Label>
          <Input
            id="ff-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Triinu"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ff-email">E-post</Label>
          <Input
            id="ff-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="sina@gmail.com"
            required
          />
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <Button
          type="submit"
          size="lg"
          className="ff-gradient-btn h-11 rounded-xl px-5 font-semibold hover:bg-transparent"
        >
          Salvesta ja jätka →
        </Button>
      </form>
    </section>
  );
}
