import { NextResponse } from "next/server";
import { resolveViewer } from "@/lib/auth";
import { searchListings } from "@/lib/catalog";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const result = searchListings(url.searchParams);
  const viewer = await resolveViewer(request);
  if (viewer) {
    return NextResponse.json(result);
  }
  // Guests only see seeded sample listings — not IMAP/paste mailbox content.
  return NextResponse.json({
    ...result,
    listings: result.listings.filter(
      (l) =>
        l.id.includes("seed") ||
        Boolean(l.emailId && String(l.emailId).startsWith("seed")),
    ),
    sampleData: true,
  });
}
