import { NextResponse } from "next/server";
import { syncImapMailbox } from "@/lib/imap-sync";

export async function POST() {
  try {
    const result = await syncImapMailbox();
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "IMAP sünkroon ebaõnnestus.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
