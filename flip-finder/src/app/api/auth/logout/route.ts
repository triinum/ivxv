import { NextResponse } from "next/server";
import { clearSessionCookieHeader, webAppBase } from "@/lib/auth-http";

export const runtime = "nodejs";

function baseUrl(): string {
  return webAppBase();
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const returnTo = url.searchParams.get("returnTo") || "/postkast";
  const res = NextResponse.redirect(new URL(returnTo, baseUrl()));
  res.headers.append("set-cookie", clearSessionCookieHeader());
  return res;
}

export async function GET(request: Request) {
  return POST(request);
}
