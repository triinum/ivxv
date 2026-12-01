import { NextResponse } from "next/server";
import { resolveViewer } from "@/lib/auth";
import { googleConfigured, googleRedirectUri } from "@/lib/google-oauth";
import { setAlertEmail } from "@/lib/user-store";
import { isValidEmail } from "@/lib/user-prefs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const viewer = await resolveViewer(request);
  return NextResponse.json(
    {
      authenticated: Boolean(viewer),
      user: viewer
        ? {
            sub: viewer.sub,
            email: viewer.email,
            name: viewer.name,
            provider: viewer.provider,
            alertEmail: viewer.alertEmail,
            simulated: viewer.simulated ?? false,
          }
        : null,
      googleOAuthConfigured: googleConfigured(),
      googleLoginUrl: googleConfigured()
        ? "/api/oauth/google/start"
        : null,
      googleRedirectUri: googleConfigured() ? googleRedirectUri() : null,
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  const viewer = await resolveViewer(request);
  if (!viewer) {
    return NextResponse.json({ error: "Logi esmalt sisse." }, { status: 401 });
  }
  let body: { alertEmail?: string; name?: string };
  try {
    body = (await request.json()) as { alertEmail?: string; name?: string };
  } catch {
    return NextResponse.json({ error: "Vigane JSON" }, { status: 400 });
  }
  const alertEmail = (body.alertEmail || "").trim().toLowerCase();
  if (!isValidEmail(alertEmail)) {
    return NextResponse.json(
      { error: "Sisesta korrektne e-posti aadress." },
      { status: 400 },
    );
  }
  const updated = await setAlertEmail(viewer.sub, alertEmail);
  if (!updated) {
    return NextResponse.json({ error: "Kasutajat ei leitud." }, { status: 404 });
  }
  return NextResponse.json(
    {
      user: {
        sub: updated.sub,
        email: updated.email,
        name: updated.name,
        provider: updated.provider,
        alertEmail: updated.alertEmail,
      },
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}
