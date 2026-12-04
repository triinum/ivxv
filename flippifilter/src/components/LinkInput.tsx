"use client";

import { FormEvent, useState } from "react";

type Props = {
  busy: boolean;
  onSubmitUrl: (url: string) => void;
  onTrySample: () => void;
};

export function LinkInput({ busy, onSubmitUrl, onTrySample }: Props) {
  const [value, setValue] = useState("");

  function submit(e?: FormEvent) {
    e?.preventDefault();
    const url = value.trim();
    if (!url || busy) return;
    onSubmitUrl(url);
  }

  return (
    <section className="link-box" aria-label="Objekti link">
      <p className="link-kicker">Kleebi kuulutuse link</p>
      <form className="link-form" onSubmit={submit}>
        <input
          type="url"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="https://www.zillow.com/homedetails/… või kv.ee link"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={busy}
          aria-label="Kuulutuse URL"
        />
        <button type="submit" className="solid" disabled={busy || !value.trim()}>
          {busy ? "Laen…" : "Analüüsi"}
        </button>
      </form>
      <div className="link-helpers">
        <button type="button" className="ghost dark" onClick={onTrySample} disabled={busy}>
          Proovi näidisega
        </button>
        <span className="link-hint">
          DealMachine-stiilis sisend — üks kast, üks link, küsimus: kas sobib flipiks?
        </span>
      </div>
    </section>
  );
}
