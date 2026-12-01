import { NextResponse } from "next/server";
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
