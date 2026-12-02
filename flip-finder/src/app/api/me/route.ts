import { NextResponse } from "next/server";
import { parseWish, type Wish } from "@flip-finder/shared";
import type { NotifyMinTier } from "@flip-finder/shared";
import { authAllowlistConfigured, resolveViewer } from "@/lib/auth";
import { googleConfigured, googleRedirectUri } from "@/lib/google-oauth";
import { isValidEmail } from "@/lib/user-prefs";
import {
  DEFAULT_NOTIFY,
  getUser,
  updateUserPrefs,
  type NotifyPrefs,
  type StoredUser,
} from "@/lib/user-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function publicUser(user: StoredUser, simulated?: boolean) {
  const notify = user.notify ?? DEFAULT_NOTIFY;
  return {
    sub: user.sub,
    email: user.email,
    name: user.name,
    provider: user.provider,
    alertEmail: user.alertEmail,
    wishQuery: user.wishQuery ?? "",
    savedWish: user.savedWish ?? null,
    notify: {
      enabled: Boolean(notify.enabled),
      emailDigest: notify.emailDigest !== false,
      minTier: notify.minTier ?? "good",
      lastScanAt: notify.lastScanAt ?? null,
      pushEnabled: Boolean(notify.pushSubscription?.endpoint),
    },
    simulated: simulated ?? false,
  };
}

export async function GET(request: Request) {
  const viewer = await resolveViewer(request);
  const googleReady = googleConfigured() && authAllowlistConfigured();
  if (!viewer) {
    return NextResponse.json(
      {
        authenticated: false,
        user: null,
        googleOAuthConfigured: googleReady,
        googleLoginUrl: googleReady ? "/api/oauth/google/start" : null,
        googleRedirectUri: googleConfigured() ? googleRedirectUri() : null,
        authAllowlistConfigured: authAllowlistConfigured(),
      },
      { headers: { "cache-control": "private, no-store" } },
    );
  }
  const full = await getUser(viewer.sub);
  const user = full ?? {
    sub: viewer.sub,
    email: viewer.email,
    name: viewer.name,
    provider: viewer.provider,
    alertEmail: viewer.alertEmail,
    updatedAt: new Date().toISOString(),
  };
  return NextResponse.json(
    {
      authenticated: true,
      user: publicUser(user, viewer.simulated),
      googleOAuthConfigured: googleReady,
      googleLoginUrl: googleReady ? "/api/oauth/google/start" : null,
      googleRedirectUri: googleConfigured() ? googleRedirectUri() : null,
      authAllowlistConfigured: authAllowlistConfigured(),
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  const viewer = await resolveViewer(request);
  if (!viewer) {
    return NextResponse.json({ error: "Logi esmalt sisse." }, { status: 401 });
  }
  let body: {
    alertEmail?: string;
    name?: string;
    wishQuery?: string;
    savedWish?: Wish | null;
    notify?: Partial<NotifyPrefs> & { minTier?: NotifyMinTier };
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Vigane JSON" }, { status: 400 });
  }

  const patch: Parameters<typeof updateUserPrefs>[1] = {};

  if (body.alertEmail != null) {
    const alertEmail = body.alertEmail.trim().toLowerCase();
    if (!isValidEmail(alertEmail)) {
      return NextResponse.json(
        { error: "Sisesta korrektne e-posti aadress." },
        { status: 400 },
      );
    }
    patch.alertEmail = alertEmail;
  }

  if (body.wishQuery != null || body.savedWish !== undefined) {
    const wishQuery =
      body.wishQuery != null
        ? body.wishQuery.trim()
        : body.savedWish?.raw?.trim() || "";
    const savedWish =
      body.savedWish !== undefined
        ? body.savedWish
        : wishQuery
          ? parseWish(wishQuery)
          : null;
    patch.wishQuery = wishQuery;
    patch.savedWish = savedWish;
  }

  if (body.notify) {
    patch.notify = body.notify;
  }

  if (
    patch.alertEmail == null &&
    patch.wishQuery === undefined &&
    patch.savedWish === undefined &&
    !patch.notify
  ) {
    return NextResponse.json(
      { error: "Pole midagi salvestada." },
      { status: 400 },
    );
  }

  const updated = await updateUserPrefs(viewer.sub, patch);
  if (!updated) {
    return NextResponse.json({ error: "Kasutajat ei leitud." }, { status: 404 });
  }
  return NextResponse.json(
    { user: publicUser(updated, viewer.simulated) },
    { headers: { "cache-control": "private, no-store" } },
  );
}
