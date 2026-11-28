import { NextResponse } from "next/server";
import { googleConfigured, googleRedirectUri } from "@/lib/google-oauth";

export async function GET() {
  return NextResponse.json({
    googleOAuthConfigured: googleConfigured(),
    redirectUri: googleConfigured() ? googleRedirectUri() : null,
  });
}
