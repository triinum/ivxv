import { NextResponse } from "next/server";
import {
  bandFromZornadeValuation,
  omiBandForListing,
  OMI_DATA_META,
  type Listing,
} from "@flip-finder/shared";
import { lookupOmiByAddress, zornadeConfigured } from "@/lib/zornade";
import {
  CATASTO_WFS_DOCS_URL,
  catastoWfsBboxUrl,
  catastoWfsCapabilitiesUrl,
  catastoWmsCapabilitiesUrl,
  DATA_SOURCES,
} from "@flip-finder/shared";
import { resolveViewer } from "@/lib/auth";

export const runtime = "nodejs";

/**
 * GET /api/omi/lookup?address=...&city=...&region=...
 * Returns bundled OMI open-data band + optional live Zornade valuation.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const address = (url.searchParams.get("address") ?? "").trim().slice(0, 200);
  const city = (url.searchParams.get("city") ?? "").trim().slice(0, 80);
  const region = (url.searchParams.get("region") ?? "").trim().slice(0, 80);
  const price = Number(url.searchParams.get("price") ?? "0");
  const area = Number(url.searchParams.get("area") ?? "0");

  if (!address) {
    return NextResponse.json({ error: "address required" }, { status: 400 });
  }
  const viewer = await resolveViewer(req);

  const listing: Listing = {
    id: "omi-lookup",
    address,
    city: city || region || "Italia",
    region: region || undefined,
    price: Number.isFinite(price) && price > 0 ? price : 1,
    rooms: 0,
    area: Number.isFinite(area) && area > 0 ? area : 1,
    listingUrl: "https://www.idealista.it/",
    source: "paste",
  };

  const openBand = omiBandForListing(listing);
  let live = null as Awaited<ReturnType<typeof lookupOmiByAddress>>;
  let liveBand = null as ReturnType<typeof bandFromZornadeValuation> | null;
  let wfsBbox: string | null = null;

  // Paid Zornade live lookup only for signed-in viewers.
  if (viewer && zornadeConfigured()) {
    try {
      live = await lookupOmiByAddress(address, city || undefined);
      if (live) {
        liveBand = bandFromZornadeValuation({
          region: live.region || openBand.region,
          city: live.city,
          saleMin: live.saleMin,
          saleMax: live.saleMax,
          rentMin: live.rentMin,
          rentMax: live.rentMax,
          zone: live.zone,
        });
        if (live.lat != null && live.lng != null) {
          wfsBbox = catastoWfsBboxUrl(live.lat, live.lng);
        }
      }
    } catch {
      live = null;
      liveBand = null;
    }
  }

  return NextResponse.json({
    openBand,
    liveBand,
    live: live
      ? {
          parcelId: live.parcelId,
          city: live.city,
          region: live.region,
          zone: live.zone,
          propertyType: live.propertyType,
          condition: live.condition,
          lat: live.lat,
          lng: live.lng,
        }
      : null,
    zornadeConfigured: zornadeConfigured(),
    meta: OMI_DATA_META,
    sources: {
      ...DATA_SOURCES,
      catastoWfsCapabilities: catastoWfsCapabilitiesUrl(),
      catastoWmsCapabilities: catastoWmsCapabilitiesUrl(),
      catastoWfsDocs: CATASTO_WFS_DOCS_URL,
      catastoWfsBbox: wfsBbox,
    },
  });
}
