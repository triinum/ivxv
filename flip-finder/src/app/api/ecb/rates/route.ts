import { NextResponse } from "next/server";
import { fetchEcbMortgageRates } from "@/lib/ecb-rates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/ecb/rates
 * Live ECB MIR mortgage rates (Italy + euro area) for the financing section.
 */
export async function GET() {
  try {
    const data = await fetchEcbMortgageRates();
    if (!data.italy && !data.euroArea) {
      return NextResponse.json(
        { error: "ECB andmeid ei õnnestunud laadida." },
        { status: 502 },
      );
    }
    return NextResponse.json(
      {
        ...data,
        docsUrl:
          "https://data.ecb.europa.eu/help/api/data",
        note:
          "Allikas: ECB MIR — uued eluasemelaenud majapidamistele (new business).",
      },
      {
        headers: {
          "cache-control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      },
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "ECB päring ebaõnnestus";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
