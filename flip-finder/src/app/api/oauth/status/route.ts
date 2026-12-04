import { NextResponse } from "next/server";
import { authAllowlistConfigured } from "@/lib/auth-allowlist";
import {
  googleConfigured,
  googleRedirectUri,
  oauthConfigFingerprint,
} from "@/lib/google-oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const ready = googleConfigured() && authAllowlistConfigured();
  return NextResponse.json({
    googleOAuthConfigured: ready,
    authAllowlistConfigured: authAllowlistConfigured(),
    redirectUri: googleConfigured() ? googleRedirectUri() : null,
    fingerprint: oauthConfigFingerprint(),
  });
}
