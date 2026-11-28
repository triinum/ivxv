import {
  extractListingFields,
  filterInbox,
  MAX_EMAIL_BODY_CHARS,
  MAX_WISH_CHARS,
  missingListingFields,
  parseEmailListing,
  parseWish,
  SEED_EMAILS,
  type EmailMessage,
  type EmailSource,
  type Listing,
  type Wish,
} from "@flip-finder/shared";

const MAX_STORED_ITEMS = 50;

type StoredItem = {
  email: EmailMessage;
  listing: Listing | null;
};

type MemoryStore = {
  items: StoredItem[];
};

declare global {
  // eslint-disable-next-line no-var
  var __flipFinderPasteStore: MemoryStore | undefined;
}

function memoryStore(): MemoryStore {
  if (!globalThis.__flipFinderPasteStore) {
    globalThis.__flipFinderPasteStore = { items: [] };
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

export function imapConfigured(): boolean {
  return Boolean(
    process.env.EAGENT_IMAP_HOST?.trim() &&
      process.env.EAGENT_IMAP_USER?.trim() &&
      process.env.EAGENT_IMAP_PASSWORD?.trim(),
  );
}

/** Address Idealista/Immobiliare alerts should use. */
export function getInboundAddress(): string {
  const inbound = process.env.INBOUND_EMAIL?.trim();
  if (inbound) return inbound;
  const imapUser = process.env.EAGENT_IMAP_USER?.trim();
  if (imapUser) return imapUser;
  return "alerts@flip-finder.local";
}

export function isDemoInboundAddress(address = getInboundAddress()): boolean {
  return /\.local$/i.test(address) || address.includes("flip-finder.local");
}

export function listEmails(): EmailMessage[] {
  const byId = new Map<string, EmailMessage>();
  for (const email of SEED_EMAILS) {
    const listing = listingFromEmail(email);
    byId.set(email.id, {
      ...email,
      listingId: listing?.id,
      parseError: listing
        ? undefined
        : "Ei õnnestunud kuulutust parsida (hind, aadress, pind, toad, link).",
    });
  }
  for (const { email, listing } of memoryStore().items) {
    byId.set(email.id, {
      ...email,
      listingId: listing?.id,
      parseError: listing
        ? undefined
        : email.parseError ||
          "Ei õnnestunud kuulutust parsida (hind, aadress, pind, toad, link).",
    });
  }
  return [...byId.values()].sort((a, b) =>
    a.receivedAt < b.receivedAt ? 1 : -1,
  );
}

export function getInboxListings(): Listing[] {
  const listings: Listing[] = [];
  for (const email of SEED_EMAILS) {
    const listing = listingFromEmail(email);
    if (listing) listings.push(listing);
  }
  for (const { listing } of memoryStore().items) {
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
  const q = (searchParams.get("q") ?? "").slice(0, MAX_WISH_CHARS);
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
  sampleData: boolean;
} {
  const wish = wishFromSearchParams(searchParams);
  return {
    wish,
    listings: filterInbox(getInboxListings(), wish),
    sampleData: isDemoInboundAddress(),
  };
}

function storeItem(email: EmailMessage, listing: Listing | null) {
  const store = memoryStore();
  store.items = store.items.filter((p) => p.email.id !== email.id);
  store.items.unshift({ email, listing });
  if (store.items.length > MAX_STORED_ITEMS) {
    store.items.length = MAX_STORED_ITEMS;
  }
}

export function ingestInboundEmail(input: {
  id?: string;
  from: string;
  subject: string;
  text: string;
  html?: string;
  source: EmailSource;
  receivedAt?: string;
}): { email: EmailMessage; listing: Listing | null } {
  const id =
    input.id ??
    `${input.source}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email: EmailMessage = {
    id,
    receivedAt: input.receivedAt ?? new Date().toISOString(),
    from: input.from,
    to: getInboundAddress(),
    subject: input.subject || "(ilma pealkirjata)",
    text: input.text.slice(0, MAX_EMAIL_BODY_CHARS),
    html: input.html,
    source: input.source,
  };
  const listing = listingFromEmail(email);
  email.listingId = listing?.id;
  if (!listing) {
    email.parseError =
      "Ei õnnestunud kuulutust parsida (hind, aadress, pind, toad, link).";
  }
  storeItem(email, listing);
  return { email, listing };
}

export function addPastedListing(text: string): {
  email: EmailMessage;
  listing: Listing;
} {
  const clipped = text.slice(0, MAX_EMAIL_BODY_CHARS);
  const result = ingestInboundEmail({
    from: "paste@local",
    subject: "Kleebitud kuulutus",
    text: clipped,
    source: "paste",
  });
  if (!result.listing) {
    const missing = missingListingFields(extractListingFields(clipped));
    throw new Error(
      missing.length
        ? `Puudu: ${missing.join(", ")}. Lisa ka kuulutuse Idealista/Immobiliare URL, kui seda pole.`
        : "Kirjast ei õnnestunud kuulutust lugeda.",
    );
  }
  return { email: result.email, listing: result.listing };
}

export function sampleConfig() {
  const inboundEmail = getInboundAddress();
  const imap = imapConfigured();
  return {
    inboundEmail,
    smtpPort: null,
    imapConfigured: imap,
    demoAddress: isDemoInboundAddress(inboundEmail),
    googleOAuthConfigured: false,
    googleConnected: false,
    googleEmail: null,
    sampleData: isDemoInboundAddress(inboundEmail) && !imap,
    syncMethods: { oauth: false, password: imap },
  };
}
