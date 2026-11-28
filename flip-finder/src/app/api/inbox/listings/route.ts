import { NextResponse } from "next/server";
import { searchListings } from "@/lib/catalog";

export async function GET(request: Request) {
  const url = new URL(request.url);
  return NextResponse.json(searchListings(url.searchParams));
}
