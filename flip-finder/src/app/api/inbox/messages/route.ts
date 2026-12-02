import { NextResponse } from "next/server";
import { resolveViewer } from "@/lib/auth";
import { listEmails } from "@/lib/catalog";

export async function GET(request: Request) {
  const viewer = await resolveViewer(request);
  if (!viewer) {
    return NextResponse.json({ error: "Logi esmalt sisse." }, { status: 401 });
  }
  return NextResponse.json({ messages: listEmails(), sampleData: true });
}
