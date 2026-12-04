import { NextResponse } from "next/server";
import { clearSessionCookieHeader, webAppBase } from "@/lib/auth-http";
import { safeReturnPath } from "@/lib/safe-url";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const url = new URL(request.url);
  const returnTo = safeReturnPath(url.searchParams.get("returnTo"));
  const res = NextResponse.redirect(new URL(returnTo, webAppBase()));
  res.headers.append("set-cookie", clearSessionCookieHeader());
  return res;
}

export async function GET(request: Request) {
  return POST(request);
}
