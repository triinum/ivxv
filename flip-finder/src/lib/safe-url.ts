/**
 * Allow only same-app relative paths (open-redirect safe).
 * Rejects protocol-relative URLs and absolute URLs.
 */
export function safeReturnPath(
  raw: string | null | undefined,
  fallback = "/postkast",
): string {
  if (!raw) return fallback;
  const value = raw.trim();
  if (!value.startsWith("/")) return fallback;
  if (value.startsWith("//")) return fallback;
  if (value.includes("://")) return fallback;
  if (value.includes("\\")) return fallback;
  return value;
}

const PUSH_ENDPOINT_ALLOWLIST = [
  /^https:\/\/fcm\.googleapis\.com\//i,
  /^https:\/\/[^/]+\.googleapis\.com\/.*fcm/i,
  /^https:\/\/updates\.push\.services\.mozilla\.com\//i,
  /^https:\/\/[^/]+\.push\.services\.mozilla\.com\//i,
  /^https:\/\/web\.push\.apple\.com\//i,
  /^https:\/\/[^/]+\.push\.apple\.com\//i,
  /^https:\/\/[^/]+\.notify\.windows\.com\//i,
];

/** Only store Web Push endpoints on known push provider hosts. */
export function isAllowedPushEndpoint(endpoint: string): boolean {
  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:") return false;
    return PUSH_ENDPOINT_ALLOWLIST.some((re) => re.test(url.href));
  } catch {
    return false;
  }
}
