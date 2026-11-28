import { createHash, randomBytes } from "node:crypto";

const SCOPES = [
  "openid",
  "email",
  // Read-only Gmail — enough for Idealista/Immobiliare alerts
  "https://www.googleapis.com/auth/gmail.readonly",
].join(" ");

export function googleConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim(),
  );
}

export function googleRedirectUri(): string {
  if (process.env.GOOGLE_REDIRECT_URI?.trim()) {
    return process.env.GOOGLE_REDIRECT_URI.trim();
  }
  const base = (
    process.env.WEB_APP_URL ||
    process.env.NEXT_PUBLIC_WEB_APP_URL ||
    "http://127.0.0.1:43123"
  ).replace(/\/$/, "");
  return `${base}/api/oauth/google/callback`;
}

export function buildGoogleAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: SCOPES,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export function newOAuthState(): string {
  return randomBytes(24).toString("hex");
}

export function stateCookieValue(state: string): string {
  const sig = createHash("sha256")
    .update(`${state}:${process.env.GOOGLE_CLIENT_SECRET || ""}`)
    .digest("hex")
    .slice(0, 16);
  return `${state}.${sig}`;
}

export function verifyStateCookie(
  cookie: string | undefined,
  state: string,
): boolean {
  if (!cookie) return false;
  return cookie === stateCookieValue(state);
}

export async function exchangeGoogleCode(code: string): Promise<{
  email: string;
  accessToken: string;
  refreshToken: string;
  expiry: number;
}> {
  const body = new URLSearchParams({
    code,
    client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
    client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
    redirect_uri: googleRedirectUri(),
    grant_type: "authorization_code",
  });
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  const data = (await res.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    id_token?: string;
    error?: string;
    error_description?: string;
  };
  if (!res.ok || !data.access_token || !data.refresh_token) {
    throw new Error(
      data.error_description ||
        data.error ||
        "Google tokenivahetus ebaõnnestus (refresh token puudub).",
    );
  }

  let email = "";
  if (data.id_token) {
    try {
      email =
        (
          JSON.parse(
            Buffer.from(
              data.id_token.split(".")[1] ?? "",
              "base64url",
            ).toString("utf8"),
          ) as { email?: string }
        ).email ?? "";
    } catch {
      /* ignore */
    }
  }
  if (!email) {
    const info = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { authorization: `Bearer ${data.access_token}` },
    });
    const profile = (await info.json()) as { email?: string };
    email = profile.email || "";
  }
  if (!email) throw new Error("Google'i e-posti aadressi ei saanud.");

  return {
    email,
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiry: Date.now() + (data.expires_in ?? 3600) * 1000 - 60_000,
  };
}
