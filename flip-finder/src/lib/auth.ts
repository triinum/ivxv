import {
  authAllowlistConfigured,
  isGoogleEmailAllowed,
} from "@/lib/auth-allowlist";
import {
  readSessionCookie,
  verifySession,
  type SessionUser,
} from "@/lib/session";
import { getUser, upsertUser, type StoredUser } from "@/lib/user-store";

export type AuthViewer = {
  sub: string;
  email: string;
  name: string;
  provider: "google" | "cursor";
  alertEmail: string;
  simulated?: boolean;
};

type IdentityModule = {
  getIdentity: (request: Request) => Promise<{
    verified: boolean;
    kind?: string;
    email?: string;
    name?: string;
    sub?: string;
    simulated?: boolean;
  }>;
};

async function loadIdentityModule(): Promise<IdentityModule | null> {
  // Cursor-published apps: <app>/cursor/identity.ts (next to services/web or flip-finder root).
  try {
    return (await import("../../cursor/identity")) as IdentityModule;
  } catch {
    return null;
  }
}

async function fromCursorIdentity(
  request: Request,
): Promise<AuthViewer | null> {
  try {
    const mod = await loadIdentityModule();
    if (!mod?.getIdentity) return null;
    const identity = await mod.getIdentity(request);
    if (!identity?.verified || identity.kind === "key") return null;
    const email = (identity.email || "").trim().toLowerCase();
    if (!email || !identity.sub) return null;
    const stored = await upsertUser({
      sub: `cursor:${identity.sub}`,
      email,
      name: identity.name || email.split("@")[0],
      provider: "cursor",
    });
    return {
      sub: stored.sub,
      email: stored.email,
      name: stored.name,
      provider: "cursor",
      alertEmail: stored.alertEmail,
      simulated: Boolean(identity.simulated),
    };
  } catch {
    return null;
  }
}

/**
 * Signed-in viewer for privileged routes (inbox, IMAP, paid APIs).
 * Google sessions require AUTH_ALLOWED_EMAILS; Cursor identity is
 * platform-gated for private/team apps.
 */
export async function resolveViewer(
  request: Request,
): Promise<AuthViewer | null> {
  const token = readSessionCookie(request.headers.get("cookie"));
  const session = verifySession(token);
  if (session) {
    if (session.provider === "google") {
      if (!isGoogleEmailAllowed(session.email)) {
        return null;
      }
    }
    let stored: StoredUser | null = await getUser(session.sub);
    if (!stored) {
      stored = await upsertUser({
        sub: session.sub,
        email: session.email,
        name: session.name,
        provider: session.provider,
      });
    }
    if (stored.provider === "google" && !isGoogleEmailAllowed(stored.email)) {
      return null;
    }
    return {
      sub: stored.sub,
      email: stored.email,
      name: stored.name || session.name,
      provider: stored.provider,
      alertEmail: stored.alertEmail,
    };
  }

  return fromCursorIdentity(request);
}

export { authAllowlistConfigured, isGoogleEmailAllowed };

export type { SessionUser };
