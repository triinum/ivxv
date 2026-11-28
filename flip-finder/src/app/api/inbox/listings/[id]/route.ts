import { NextResponse } from "next/server";
import { getListingById } from "@/lib/catalog";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const listing = getListingById(decodeURIComponent(id));
  if (!listing) {
    return NextResponse.json({ error: "Kuulutust ei leitud." }, { status: 404 });
  }
  return NextResponse.json({ listing });
}
