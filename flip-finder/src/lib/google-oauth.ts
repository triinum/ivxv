/**
 * Gmail OAuth is intentionally disabled in the web app.
 * Primary path: forward Idealista/Immobiliare alerts to INBOUND_EMAIL.
 * Mailbox OAuth (if needed) lives only in the separate inbox service.
 */

export function googleConfigured(): boolean {
  return false;
}

export function googleRedirectUri(): string {
  const base = (
    process.env.WEB_APP_URL ||
    process.env.NEXT_PUBLIC_WEB_APP_URL ||
    "http://127.0.0.1:43123"
  ).replace(/\/$/, "");
  return `${base}/api/oauth/google/callback`;
}
