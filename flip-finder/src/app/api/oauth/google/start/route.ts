import { NextResponse } from "next/server";
import {
  buildGoogleAuthUrl,
  googleConfigured,
  newOAuthState,
  stateCookieValue,
} from "@/lib/google-oauth";

export async function GET() {
  if (!googleConfigured()) {
    return NextResponse.json(
      {
        error:
          "Google OAuth pole seadistatud. Lisa GOOGLE_CLIENT_ID ja GOOGLE_CLIENT_SECRET.",
      },
      { status: 400 },
    );
  }
  const state = newOAuthState();
  const res = NextResponse.redirect(buildGoogleAuthUrl(state));
  res.cookies.set("ff_oauth_state", stateCookieValue(state), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 15 * 60,
  });
  return res;
}
