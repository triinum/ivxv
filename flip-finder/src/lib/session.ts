import { createHmac, timingSafeEqual } from "node:crypto";

export type SessionUser = {
  sub: string;
  email: string;
  name: string;
  provider: "google" | "cursor";
  exp: number;
};

const COOKIE = "ff_session";
const MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30 days

/** Signing key from env only — never a shipped literal fallback. */
function secret(): string | null {
  const value =
    process.env.SESSION_SECRET?.trim() ||
    process.env.GOOGLE_CLIENT_SECRET?.trim() ||
    "";
  return value || null;
}

export function sessionSecretConfigured(): boolean {
  return Boolean(secret());
}

function b64url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function fromB64url(input: string): Buffer {
  const pad = input.length % 4 === 0 ? "" : "=".repeat(4 - (input.length % 4));
  return Buffer.from(input.replace(/-/g, "+").replace(/_/g, "/") + pad, "base64");
}

export function signSession(user: Omit<SessionUser, "exp">): string {
  const key = secret();
  if (!key) {
    throw new Error(
      "SESSION_SECRET (või GOOGLE_CLIENT_SECRET) peab olema seadistatud.",
    );
  }
  const payload: SessionUser = {
    ...user,
    exp: Math.floor(Date.now() / 1000) + MAX_AGE_SEC,
  };
  const body = b64url(JSON.stringify(payload));
  const sig = createHmac("sha256", key).update(body).digest();
  return `${body}.${b64url(sig)}`;
}

export function verifySession(token: string | undefined | null): SessionUser | null {
  const key = secret();
  if (!key || !token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = createHmac("sha256", key).update(body).digest();
  let got: Buffer;
  try {
    got = fromB64url(sig);
  } catch {
    return null;
  }
  if (got.length !== expected.length || !timingSafeEqual(got, expected)) {
    return null;
  }
  try {
    const payload = JSON.parse(fromB64url(body).toString("utf8")) as SessionUser;
    if (!payload?.sub || !payload?.email || !payload.exp) return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function sessionCookieHeader(token: string): string {
  const secure =
    process.env.NODE_ENV === "production" ||
    Boolean(process.env.CURSOR_APP_ID) ||
    Boolean(process.env.VERCEL);
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE_SEC}${secure ? "; Secure" : ""}`;
}

export function clearSessionCookieHeader(): string {
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function readSessionCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(/(?:^|;\s*)ff_session=([^;]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

export { COOKIE as SESSION_COOKIE_NAME, MAX_AGE_SEC as SESSION_MAX_AGE_SEC };
