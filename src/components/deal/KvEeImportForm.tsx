'use client';

import { useState } from 'react';
import type { EnrichedListing } from '@/modules/listings';
import styles from './KvEeImportForm.module.css';

interface KvEeImportFormProps {
  onImported: (deal: EnrichedListing) => void;
}

interface ImportResponse {
  status?: 'imported' | 'needs_html';
  deal?: EnrichedListing;
  message?: string;
  error?: string;
}

export function KvEeImportForm({ onImported }: KvEeImportFormProps) {
  const [url, setUrl] = useState('');
  const [html, setHtml] = useState('');
  const [needsHtml, setNeedsHtml] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    setHint(null);
    try {
      const response = await fetch('/api/listings/from-url', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          url,
          html: html.trim() ? html : undefined,
        }),
      });
      const data = (await response.json()) as ImportResponse;
      if (response.status === 409 || data.status === 'needs_html') {
        setNeedsHtml(true);
        setHint(data.message ?? 'Kleebi kuulutuse HTML või tekst.');
        return;
      }
      if (!response.ok || !data.deal) {
        setError(data.error ?? 'Import ebaõnnestus');
        return;
      }
      onImported(data.deal);
      setHtml('');
      setNeedsHtml(false);
      setHint(`Lisatud: ${data.deal.listing.address}`);
    } catch {
      setError('Võrguviga — proovi uuesti');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.box}>
      <p className={styles.label}>Lisa kv.ee kuulutus</p>
      <input
        className={styles.input}
        type="url"
        placeholder="https://www.kv.ee/..."
        value={url}
        onChange={(e) => setUrl(e.target.value)}
      />
      {(needsHtml || html) && (
        <textarea
          className={styles.area}
          rows={4}
          placeholder="Kleebi kuulutuse tekst või HTML (Cloudflare blokeerib otsefetchi)"
          value={html}
          onChange={(e) => setHtml(e.target.value)}
        />
      )}
      <button
        type="button"
        className={styles.button}
        disabled={busy || url.trim().length < 12}
        onClick={() => void submit()}
      >
        {busy ? 'Importin…' : 'Impordi kaardile'}
      </button>
      {hint && <p className={styles.hint}>{hint}</p>}
      {error && <p className={styles.error}>{error}</p>}
    </div>
  );
}
