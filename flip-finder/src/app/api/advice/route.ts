import { NextResponse } from "next/server";
import {
  buildAdviceFacts,
  buildDealMemo,
  buildFallbackAdvice,
  compareListingToOmi,
  estimateArv,
  type Listing,
  type OmiBand,
} from "@flip-finder/shared";
import {
  adviceProvidersConfigured,
  generateAdvisorAdvice,
} from "@/lib/llm-advice";
import { resolveViewer } from "@/lib/auth";

export const runtime = "nodejs";

type Body = {
  listing?: Listing;
  rentPerM2?: number;
  offer?: number;
  rentMonthly?: number;
  netYield?: number | null;
  cashflow?: number;
  renoTotal?: number;
  valueAfterReno?: number | null;
  profitAfterReno?: number | null;
  liveBand?: OmiBand | null;
  /** Spese condominiali / monthly maintenance from the analysis UI. */
  condoFeesMonthly?: number;
};

export async function POST(req: Request) {
  const contentType = req.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return NextResponse.json(
      { error: "Content-Type peab olema application/json" },
      { status: 415 },
    );
  }

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Vigane JSON" }, { status: 400 });
  }

  const listing = body.listing;
  if (!listing?.address || !listing.price || !listing.area) {
    return NextResponse.json({ error: "listing puudub" }, { status: 400 });
  }

  const rentPerM2 =
    typeof body.rentPerM2 === "number" && Number.isFinite(body.rentPerM2)
      ? body.rentPerM2
      : 0;
  const liveBand = body.liveBand ?? undefined;
  const omi = compareListingToOmi(listing, rentPerM2, liveBand);
  const offer =
    typeof body.offer === "number" && Number.isFinite(body.offer)
      ? body.offer
      : listing.price * 0.9;
  const rentMonthly =
    typeof body.rentMonthly === "number" && Number.isFinite(body.rentMonthly)
      ? body.rentMonthly
      : listing.area * (rentPerM2 || (omi.band.rentMin + omi.band.rentMax) / 2);
  const renoTotal =
    typeof body.renoTotal === "number" && Number.isFinite(body.renoTotal)
      ? body.renoTotal
      : 0;
  const valueAfterReno =
    body.valueAfterReno ??
    estimateArv(listing, {
      afterReno: Boolean(listing.needsRenovation) || renoTotal > 0,
      band: liveBand,
    }).arv;
  const profitAfterReno =
    body.profitAfterReno ??
    (valueAfterReno != null ? valueAfterReno - offer - renoTotal : null);
  const cashflow =
    typeof body.cashflow === "number" && Number.isFinite(body.cashflow)
      ? body.cashflow
      : 0;
  const netYield =
    body.netYield === undefined
      ? null
      : body.netYield;

  const memo = buildDealMemo({
    listing,
    offer,
    rentPerM2: rentPerM2 || (omi.band.rentMin + omi.band.rentMax) / 2,
    netYield,
    cashflow,
    renoTotal,
    omi,
    profitAfterReno,
  });

  const condoFeesMonthly =
    typeof body.condoFeesMonthly === "number" &&
    Number.isFinite(body.condoFeesMonthly)
      ? body.condoFeesMonthly
      : 0;

  const facts = buildAdviceFacts({
    listing,
    offer,
    rentPerM2: rentPerM2 || (omi.band.rentMin + omi.band.rentMax) / 2,
    rentMonthly,
    netYield,
    cashflow,
    renoTotal,
    valueAfterReno,
    profitAfterReno,
    omi,
    memo,
    condoFeesMonthly,
  });

  const configured = adviceProvidersConfigured();
  const viewer = await resolveViewer(req);
  // Paid LLM only for signed-in viewers; guests get the local template.
  if (!viewer || !configured) {
    return NextResponse.json({
      advice: buildFallbackAdvice(facts),
      provider: "fallback",
      configured,
      facts,
    });
  }
  try {
    const { advice, provider } = await generateAdvisorAdvice(facts);
    return NextResponse.json({
      advice,
      provider,
      configured,
      facts,
    });
  } catch {
    return NextResponse.json({
      advice: buildFallbackAdvice(facts),
      provider: "fallback",
      configured,
      facts,
    });
  }
}
