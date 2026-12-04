/**
 * Google login is fail-closed: only emails in AUTH_ALLOWED_EMAILS
 * (comma/space/semicolon separated) may become signed-in viewers.
 * Cursor identity for private/team apps stays separate (platform-gated).
 */
export function authAllowedEmails(): string[] {
  const raw = process.env.AUTH_ALLOWED_EMAILS?.trim() || "";
  if (!raw) return [];
  return [
    ...new Set(
      raw
        .split(/[,;\s]+/)
        .map((e) => e.trim().toLowerCase())
        .filter((e) => e.includes("@")),
    ),
  ];
}

export function authAllowlistConfigured(): boolean {
  return authAllowedEmails().length > 0;
}

/** True when this email may complete Google sign-in / hold an ff_session viewer. */
export function isGoogleEmailAllowed(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  if (!normalized.includes("@")) return false;
  const list = authAllowedEmails();
  if (list.length === 0) return false;
  return list.includes(normalized);
}
