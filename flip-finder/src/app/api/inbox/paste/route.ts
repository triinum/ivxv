import { NextResponse } from "next/server";
import { MAX_EMAIL_BODY_CHARS } from "@flip-finder/shared";
import { resolveViewer } from "@/lib/auth";
import { addPastedListing } from "@/lib/catalog";

function isJsonContentType(request: Request): boolean {
  const raw = request.headers.get("content-type") || "";
  const media = raw.split(";")[0]?.trim().toLowerCase() ?? "";
  return media === "application/json";
}

export async function POST(request: Request) {
  const viewer = await resolveViewer(request);
  if (!viewer) {
    return NextResponse.json({ error: "Logi esmalt sisse." }, { status: 401 });
  }
  if (!isJsonContentType(request)) {
    return NextResponse.json(
      { error: "Content-Type peab olema application/json." },
      { status: 415 },
    );
  }

  try {
    const body = (await request.json()) as { text?: string };
    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text) {
      return NextResponse.json(
        {
          error:
            "Kleebi kiri, milles on hind, aadress, pind, toad ja Idealista või Immobiliare link.",
        },
        { status: 400 },
      );
    }
    if (text.length > MAX_EMAIL_BODY_CHARS) {
      return NextResponse.json(
        {
          error: `Kiri on liiga pikk (max ${MAX_EMAIL_BODY_CHARS} märki).`,
        },
        { status: 413 },
      );
    }
    const result = addPastedListing(text);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Kirja ei õnnestunud lugeda.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
