import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  exchangeGoogleCode,
  verifyStateCookie,
} from "@/lib/google-oauth";
import { inboxUrl } from "@/lib/services";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const err = url.searchParams.get("error");
  const code = url.searchParams.get("code") ?? "";
  const state = url.searchParams.get("state") ?? "";
  const base = (
    process.env.WEB_APP_URL ||
    process.env.NEXT_PUBLIC_WEB_APP_URL ||
    "http://127.0.0.1:43123"
  ).replace(/\/$/, "");

  if (err) {
    return NextResponse.redirect(
      `${base}/postkast?gmail=error&reason=${encodeURIComponent(err)}`,
    );
  }

  const jar = await cookies();
  const cookie = jar.get("ff_oauth_state")?.value;
  if (!verifyStateCookie(cookie, state)) {
    return NextResponse.redirect(
      `${base}/postkast?gmail=error&reason=${encodeURIComponent("OAuth state vigane")}`,
    );
  }

  try {
    const tokens = await exchangeGoogleCode(code);
    const save = await fetch(inboxUrl("/oauth/google/tokens"), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: tokens.email,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiry: tokens.expiry,
      }),
    });
    if (!save.ok) {
      const data = (await save.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error || "Tokenite salvestamine ebaõnnestus.");
    }
    const res = NextResponse.redirect(
      `${base}/postkast?gmail=connected&email=${encodeURIComponent(tokens.email)}`,
    );
    res.cookies.delete("ff_oauth_state");
    return res;
  } catch (e) {
    const message = e instanceof Error ? e.message : "OAuth ebaõnnestus";
    return NextResponse.redirect(
      `${base}/postkast?gmail=error&reason=${encodeURIComponent(message)}`,
    );
  }
}
