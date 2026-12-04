import { NextResponse } from "next/server";
import { resolveViewer } from "@/lib/auth";
import { getListingById } from "@/lib/catalog";

function isSeedListing(id: string, emailId?: string): boolean {
  return (
    id.includes("seed") || Boolean(emailId && String(emailId).startsWith("seed"))
  );
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const listing = getListingById(decodeURIComponent(id));
  if (!listing) {
    return NextResponse.json({ error: "Kuulutust ei leitud." }, { status: 404 });
  }
  const viewer = await resolveViewer(request);
  if (!viewer && !isSeedListing(listing.id, listing.emailId)) {
    return NextResponse.json({ error: "Logi esmalt sisse." }, { status: 401 });
  }
  return NextResponse.json({ listing });
}
