import { createHash, randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const DATA_DIR =
  process.env.WEB_DATA_DIR?.trim() ||
  path.join(process.cwd(), ".data");
const STATE_FILE = path.join(DATA_DIR, "oauth-state.json");

const SCOPES = ["openid", "email", "profile"].join(" ");

type StateRecord = { state: string; createdAt: number };

function clientId(): string {
  return process.env.GOOGLE_CLIENT_ID?.trim() || "";
}

function clientSecret(): string {
  return process.env.GOOGLE_CLIENT_SECRET?.trim() || "";
}

export function googleConfigured(): boolean {
  return Boolean(clientId() && clientSecret());
}

export function webAppUrl(): string {
  return (
    process.env.WEB_APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_WEB_APP_URL?.trim() ||
    "http://127.0.0.1:43123"
  ).replace(/\/$/, "");
}

export function googleRedirectUri(): string {
  return (
    process.env.GOOGLE_REDIRECT_URI?.trim() ||
    `${webAppUrl()}/api/oauth/google/callback`
  );
}

export async function beginGoogleOAuth(): Promise<string> {
  if (!googleConfigured()) {
    throw new Error(
      "Google OAuth pole seadistatud. Lisa GOOGLE_CLIENT_ID ja GOOGLE_CLIENT_SECRET.",
    );
  }
  const state = randomBytes(24).toString("hex");
  await mkdir(DATA_DIR, { recursive: true });
  const record: StateRecord = { state, createdAt: Date.now() };
  await writeFile(STATE_FILE, JSON.stringify(record), "utf8");

  const params = new URLSearchParams({
    client_id: clientId(),
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: SCOPES,
    access_type: "online",
    prompt: "select_account",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

async function consumeState(state: string): Promise<boolean> {
  try {
    const raw = await readFile(STATE_FILE, "utf8");
    const record = JSON.parse(raw) as StateRecord;
    await writeFile(STATE_FILE, "{}", "utf8");
    if (!record?.state || record.state !== state) return false;
    if (Date.now() - record.createdAt > 15 * 60 * 1000) return false;
    return true;
  } catch {
    return false;
  }
}

export type GoogleProfile = {
  sub: string;
  email: string;
  name: string;
};

export async function finishGoogleOAuth(
  code: string,
  state: string,
): Promise<GoogleProfile> {
  const ok = await consumeState(state);
  if (!ok) throw new Error("OAuth state on vigane või aegunud. Proovi uuesti.");

  const body = new URLSearchParams({
    code,
    client_id: clientId(),
    client_secret: clientSecret(),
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
    id_token?: string;
    error?: string;
    error_description?: string;
  };
  if (!res.ok || !data.access_token) {
    throw new Error(
      data.error_description || data.error || "Google tokenivahetus ebaõnnestus.",
    );
  }

  let sub = "";
  let email = "";
  let name = "";
  if (data.id_token) {
    try {
      const payload = JSON.parse(
        Buffer.from(data.id_token.split(".")[1] ?? "", "base64url").toString(
          "utf8",
        ),
      ) as { sub?: string; email?: string; name?: string };
      sub = payload.sub || "";
      email = payload.email || "";
      name = payload.name || "";
    } catch {
      /* fall through */
    }
  }
  if (!email || !sub) {
    const infoRes = await fetch(
      "https://www.googleapis.com/oauth2/v2/userinfo",
      { headers: { authorization: `Bearer ${data.access_token}` } },
    );
    const info = (await infoRes.json()) as {
      id?: string;
      email?: string;
      name?: string;
    };
    email = email || info.email || "";
    name = name || info.name || "";
    sub = sub || info.id || "";
  }
  if (!email || !sub) {
    throw new Error("Google'i e-posti / kasutajat ei saanud.");
  }
  return {
    sub: `google:${sub}`,
    email: email.toLowerCase(),
    name: name || email.split("@")[0] || "Kasutaja",
  };
}

/** Stable fingerprint for debugging OAuth config (no secrets). */
export function oauthConfigFingerprint(): string {
  const id = clientId();
  if (!id) return "unset";
  return createHash("sha256").update(id).digest("hex").slice(0, 8);
}
