import { NextResponse } from "next/server";
import { addPastedListing } from "@/lib/catalog";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { text?: string };
    const text = body.text?.trim() ?? "";
    if (!text) {
      return NextResponse.json(
        {
          error:
            "Kleebi kiri, milles on hind, aadress, pind, toad ja Idealista või Immobiliare link.",
        },
        { status: 400 },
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
