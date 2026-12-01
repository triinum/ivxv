import { NextResponse } from "next/server";
import {
  googleConfigured,
  googleRedirectUri,
  oauthConfigFingerprint,
} from "@/lib/google-oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    googleOAuthConfigured: googleConfigured(),
    redirectUri: googleConfigured() ? googleRedirectUri() : null,
    fingerprint: oauthConfigFingerprint(),
  });
}
