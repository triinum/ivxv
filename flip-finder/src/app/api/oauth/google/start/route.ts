import { NextResponse } from "next/server";
import { authAllowlistConfigured } from "@/lib/auth-allowlist";
import { beginGoogleOAuth, googleConfigured, webAppUrl } from "@/lib/google-oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const base = webAppUrl();
  if (!googleConfigured()) {
    return NextResponse.redirect(
      `${base}/postkast?login=error&reason=${encodeURIComponent(
        "Google sisselogimine pole seadistatud. Lisa GOOGLE_CLIENT_ID ja GOOGLE_CLIENT_SECRET.",
      )}`,
    );
  }
  if (!authAllowlistConfigured()) {
    return NextResponse.redirect(
      `${base}/postkast?login=error&reason=${encodeURIComponent(
        "Google sisselogimine on lukus: sea AUTH_ALLOWED_EMAILS (lubatud e-postid).",
      )}`,
    );
  }
  try {
    const authUrl = await beginGoogleOAuth();
    return NextResponse.redirect(authUrl);
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Google OAuth ebaõnnestus.";
    return NextResponse.redirect(
      `${base}/postkast?login=error&reason=${encodeURIComponent(msg)}`,
    );
  }
}
