import { NextResponse } from "next/server";
import { listEmails } from "@/lib/catalog";

export async function GET() {
  return NextResponse.json({ messages: listEmails(), sampleData: true });
}
