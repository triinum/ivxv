import { NextResponse } from "next/server";
import { resolveViewer } from "@/lib/auth";
import { syncImapMailbox } from "@/lib/imap-sync";

export async function POST(request: Request) {
  const viewer = await resolveViewer(request);
  if (!viewer) {
    return NextResponse.json({ error: "Logi esmalt sisse." }, { status: 401 });
  }
  try {
    const result = await syncImapMailbox();
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "IMAP sünkroon ebaõnnestus.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
