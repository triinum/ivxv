import { NextResponse } from "next/server";
import { getVapidPublicKey } from "@/lib/web-push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const publicKey = await getVapidPublicKey();
  return NextResponse.json(
    { publicKey },
    { headers: { "cache-control": "no-store" } },
  );
}
