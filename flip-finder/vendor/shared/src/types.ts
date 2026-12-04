export type Listing = {
  id: string;
  address: string;
  city: string;
  region?: string;
  price: number;
  rooms: number;
  area: number;
  listingUrl: string;
  source: "inbox" | "paste" | "smtp" | "imap";
  emailId?: string;
  /** True when listing text suggests renovation / da ristrutturare. */
  needsRenovation?: boolean;
  /** Raw listing / email body excerpt for mentor red-flag scan. */
  description?: string;
  /** e.g. propane / GPL / metano — if parsed from text. */
  heating?: string;
  /** APE / energy class if known (A–G or "unknown"). */
  energyLabel?: string;
};

export type Wish = {
  raw: string;
  location?: string;
  region?: string;
  maxPrice?: number;
  minArea?: number;
  roomsMin?: number;
  roomsMax?: number;
  rentPerM2?: number;
  /** Prefer cheaper stock (odav / economico). */
  cheap?: boolean;
  /** Prefer renovation candidates (renoveerida / ristrutturare). */
  renovate?: boolean;
};

export type RenoJobKey =
  | "ristrutturazione"
  | "bagno"
  | "cucina"
  | "impianti";

export type RenoJob = {
  key: RenoJobKey;
  label: string;
  enabled: boolean;
  amount: number;
};

export type EmailSource = "smtp" | "imap" | "paste" | "seed";

export type EmailMessage = {
  id: string;
  receivedAt: string;
  from: string;
  to: string;
  subject: string;
  text: string;
  html?: string;
  source: EmailSource;
  listingId?: string;
  parseError?: string;
};
