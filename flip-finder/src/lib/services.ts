const INBOX_URL = (
  process.env.INBOX_SERVICE_URL ||
  process.env.NEXT_PUBLIC_INBOX_SERVICE_URL ||
  ""
).replace(/\/$/, "");

const ANALYSIS_URL = (
  process.env.ANALYSIS_SERVICE_URL ||
  process.env.NEXT_PUBLIC_ANALYSIS_SERVICE_URL ||
  "http://127.0.0.1:3002"
).replace(/\/$/, "");

/** Server-side inbox base. Empty → use same-origin /api/inbox (sample catalog). */
export function inboxUrl(path: string): string {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  if (INBOX_URL) return `${INBOX_URL}${suffix}`;
  return `/api/inbox${suffix}`;
}

export function analysisUrl(path: string): string {
  return `${ANALYSIS_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Browser-facing inbox URL — same-origin API so published preview works. */
export function publicInboxUrl(path: string): string {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `/api/inbox${suffix}`;
}
