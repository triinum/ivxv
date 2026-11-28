import {
  filterInbox,
  parseEmailListing,
  parseWish,
  SEED_EMAILS,
  type EmailMessage,
  type Listing,
  type Wish,
} from "@flip-finder/shared";

type MemoryStore = {
  emails: EmailMessage[];
};

declare global {
  // eslint-disable-next-line no-var
  var __flipFinderPasteStore: MemoryStore | undefined;
}

function memoryStore(): MemoryStore {
  if (!globalThis.__flipFinderPasteStore) {
    globalThis.__flipFinderPasteStore = { emails: [] };
  }
  return globalThis.__flipFinderPasteStore;
}

function listingFromEmail(email: EmailMessage): Listing | null {
  const listing = parseEmailListing(
    email.text || email.html || "",
    `listing-${email.id}`,
    email.source === "seed" ? "inbox" : email.source,
  );
  if (!listing) return null;
  return { ...listing, emailId: email.id };
}

export function getInboundAddress(): string {
  return process.env.INBOUND_EMAIL || "alerts@flip-finder.local";
}

export function listEmails(): EmailMessage[] {
  const byId = new Map<string, EmailMessage>();
  for (const email of [...SEED_EMAILS, ...memoryStore().emails]) {
    const listing = listingFromEmail(email);
    byId.set(email.id, {
      ...email,
      listingId: listing?.id,
      parseError: listing
        ? undefined
        : "Ei õnnestunud kuulutust parsida (hind, aadress, pind, toad, link).",
    });
  }
  return [...byId.values()].sort((a, b) =>
    a.receivedAt < b.receivedAt ? 1 : -1,
  );
}

export function getInboxListings(): Listing[] {
  const listings: Listing[] = [];
  for (const email of listEmails()) {
    const listing = listingFromEmail(email);
    if (listing) listings.push(listing);
  }
  return listings;
}

export function getListingById(id: string): Listing | null {
  return getInboxListings().find((l) => l.id === id) ?? null;
}

function num(v: string | null): number | undefined {
  if (v == null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

export function wishFromSearchParams(
  searchParams: URLSearchParams,
): Wish {
  const q = searchParams.get("q") ?? "";
  const wish = parseWish(q);
  return {
    ...wish,
    location: searchParams.get("location") || wish.location,
    region: searchParams.get("region") || wish.region,
    maxPrice: num(searchParams.get("maxPrice")) ?? wish.maxPrice,
    minArea: num(searchParams.get("minArea")) ?? wish.minArea,
    roomsMin: num(searchParams.get("roomsMin")) ?? wish.roomsMin,
    roomsMax: num(searchParams.get("roomsMax")) ?? wish.roomsMax,
    rentPerM2: num(searchParams.get("rentPerM2")) ?? wish.rentPerM2,
    cheap:
      searchParams.get("cheap") === "1"
        ? true
        : searchParams.get("cheap") === "0"
          ? false
          : wish.cheap,
    renovate:
      searchParams.get("renovate") === "1"
        ? true
        : searchParams.get("renovate") === "0"
          ? false
          : wish.renovate,
  };
}

export function searchListings(searchParams: URLSearchParams): {
  wish: Wish;
  listings: Listing[];
  sampleData: true;
} {
  const wish = wishFromSearchParams(searchParams);
  return {
    wish,
    listings: filterInbox(getInboxListings(), wish),
    sampleData: true,
  };
}

export function addPastedListing(text: string): {
  email: EmailMessage;
  listing: Listing;
} {
  const id = `paste-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email: EmailMessage = {
    id,
    receivedAt: new Date().toISOString(),
    from: "paste@local",
    to: getInboundAddress(),
    subject: "Kleebitud kuulutus",
    text,
    source: "paste",
  };
  const listing = listingFromEmail(email);
  if (!listing) {
    throw new Error(
      "Kirjast ei õnnestunud lugeda hinda, aadressi, pinda, tubade arvu ja Idealista/Immobiliare linki.",
    );
  }
  email.listingId = listing.id;
  const store = memoryStore();
  store.emails = store.emails.filter((e) => e.id !== id);
  store.emails.unshift(email);
  return { email, listing };
}

export function sampleConfig() {
  return {
    inboundEmail: getInboundAddress(),
    smtpPort: null,
    imapConfigured: false,
    googleOAuthConfigured: Boolean(
      process.env.GOOGLE_CLIENT_ID?.trim() &&
        process.env.GOOGLE_CLIENT_SECRET?.trim(),
    ),
    googleConnected: false,
    googleEmail: null,
    sampleData: true,
    syncMethods: { oauth: false, password: false },
  };
}
