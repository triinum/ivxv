import { NextResponse } from "next/server";
import { finishGoogleOAuth, webAppUrl } from "@/lib/google-oauth";
import { sessionCookieHeader, signSession } from "@/lib/session";
import { upsertUser } from "@/lib/user-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const base = webAppUrl();
  const url = new URL(request.url);
  const err = url.searchParams.get("error");
  if (err) {
    return NextResponse.redirect(
      `${base}/postkast?login=error&reason=${encodeURIComponent(err)}`,
    );
  }
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state) {
    return NextResponse.redirect(
      `${base}/postkast?login=error&reason=${encodeURIComponent(
        "OAuth kood või state puudub.",
      )}`,
    );
  }
  try {
    const profile = await finishGoogleOAuth(code, state);
    await upsertUser({
      sub: profile.sub,
      email: profile.email,
      name: profile.name,
      provider: "google",
    });
    const token = signSession({
      sub: profile.sub,
      email: profile.email,
      name: profile.name,
      provider: "google",
    });
    const res = NextResponse.redirect(`${base}/postkast?login=ok`);
    res.headers.append("set-cookie", sessionCookieHeader(token));
    return res;
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Sisselogimine ebaõnnestus.";
    return NextResponse.redirect(
      `${base}/postkast?login=error&reason=${encodeURIComponent(msg)}`,
    );
  }
}
