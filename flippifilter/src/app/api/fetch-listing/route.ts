import { NextResponse } from "next/server";
import { fetchListingText } from "@/lib/listingFetch";
import { extractDealInputs, underwriteDeal } from "@/lib/underwrite";
import { formatUnderwriteAnswer } from "@/lib/underwrite";

export const runtime = "nodejs";

type Body = {
  url?: string;
  question?: string;
};

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Vigane JSON" }, { status: 400 });
  }

  const url = (body.url || "").trim();
  if (!url) {
    return NextResponse.json({ error: "Link puudub" }, { status: 400 });
  }

  try {
    const listing = await fetchListingText(url);
    const inputs = extractDealInputs(listing.text);
    inputs.sourceUrl = listing.url;
    const underwrite = underwriteDeal(inputs);
    const question = (body.question || "Kas see sobib flipiks?").trim();
    const answer = formatUnderwriteAnswer(question, underwrite);

    return NextResponse.json(
      {
        listing: {
          url: listing.url,
          title: listing.title,
          textPreview: listing.text.slice(0, 1500),
          text: listing.text.slice(0, 50_000),
        },
        underwrite,
        answer,
        mode: "rules" as const,
      },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Kuulutuse lugemine ebaõnnestus";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
