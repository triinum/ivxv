import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Wish } from "@flip-finder/shared";
import type { NotifyMinTier } from "@flip-finder/shared";

export type PushSubscriptionJSON = {
  endpoint: string;
  expirationTime?: number | null;
  keys: { p256dh: string; auth: string };
};

export type NotifyPrefs = {
  enabled: boolean;
  /** Show / store morning digest in-app (and email address for future SMTP). */
  emailDigest: boolean;
  minTier: NotifyMinTier;
  lastScanAt?: string;
  pushSubscription?: PushSubscriptionJSON | null;
  /** Send morning digest over Twilio WhatsApp. */
  whatsappEnabled?: boolean;
  /** E.164 mobile, e.g. +3725xxxxxxx */
  whatsappTo?: string | null;
};

export type StoredUser = {
  sub: string;
  email: string;
  name: string;
  provider: "google" | "cursor";
  /** Idealista / Immobiliare alert address (defaults to login email). */
  alertEmail: string;
  /** Free-text wish as typed by the user. */
  wishQuery?: string;
  savedWish?: Wish | null;
  notify?: NotifyPrefs;
  updatedAt: string;
};

const DATA_DIR =
  process.env.WEB_DATA_DIR?.trim() ||
  path.join(process.cwd(), ".data");
const USERS_FILE = path.join(DATA_DIR, "users.json");

type Store = Record<string, StoredUser>;

const DEFAULT_NOTIFY: NotifyPrefs = {
  enabled: false,
  emailDigest: true,
  minTier: "good",
  pushSubscription: null,
  whatsappEnabled: false,
  whatsappTo: null,
};

async function readStore(): Promise<Store> {
  try {
    const raw = await readFile(USERS_FILE, "utf8");
    return JSON.parse(raw) as Store;
  } catch {
    return {};
  }
}

async function writeStore(store: Store): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(USERS_FILE, JSON.stringify(store, null, 2), "utf8");
}

function normalizeNotify(prev?: NotifyPrefs | null): NotifyPrefs {
  const whatsappTo =
    typeof prev?.whatsappTo === "string" && prev.whatsappTo.trim()
      ? prev.whatsappTo.trim()
      : null;
  return {
    ...DEFAULT_NOTIFY,
    ...(prev ?? {}),
    minTier: prev?.minTier ?? DEFAULT_NOTIFY.minTier,
    whatsappEnabled: Boolean(prev?.whatsappEnabled),
    whatsappTo,
  };
}

export async function upsertUser(input: {
  sub: string;
  email: string;
  name?: string;
  provider: "google" | "cursor";
  alertEmail?: string;
}): Promise<StoredUser> {
  const store = await readStore();
  const prev = store[input.sub];
  const user: StoredUser = {
    sub: input.sub,
    email: input.email.trim().toLowerCase(),
    name: (input.name || prev?.name || "").trim(),
    provider: input.provider,
    alertEmail: (
      input.alertEmail ||
      prev?.alertEmail ||
      input.email
    )
      .trim()
      .toLowerCase(),
    wishQuery: prev?.wishQuery,
    savedWish: prev?.savedWish ?? null,
    notify: normalizeNotify(prev?.notify),
    updatedAt: new Date().toISOString(),
  };
  store[input.sub] = user;
  await writeStore(store);
  return user;
}

export async function getUser(sub: string): Promise<StoredUser | null> {
  const store = await readStore();
  return store[sub] ?? null;
}

export async function listUsers(): Promise<StoredUser[]> {
  const store = await readStore();
  return Object.values(store);
}

export async function setAlertEmail(
  sub: string,
  alertEmail: string,
): Promise<StoredUser | null> {
  const store = await readStore();
  const prev = store[sub];
  if (!prev) return null;
  prev.alertEmail = alertEmail.trim().toLowerCase();
  prev.updatedAt = new Date().toISOString();
  store[sub] = prev;
  await writeStore(store);
  return prev;
}

export async function updateUserPrefs(
  sub: string,
  patch: {
    alertEmail?: string;
    wishQuery?: string;
    savedWish?: Wish | null;
    notify?: Partial<NotifyPrefs>;
  },
): Promise<StoredUser | null> {
  const store = await readStore();
  const prev = store[sub];
  if (!prev) return null;
  if (patch.alertEmail != null) {
    prev.alertEmail = patch.alertEmail.trim().toLowerCase();
  }
  if (patch.wishQuery !== undefined) prev.wishQuery = patch.wishQuery;
  if (patch.savedWish !== undefined) prev.savedWish = patch.savedWish;
  if (patch.notify) {
    const cleaned = Object.fromEntries(
      Object.entries(patch.notify).filter(([, v]) => v !== undefined),
    ) as Partial<NotifyPrefs>;
    prev.notify = normalizeNotify({
      ...normalizeNotify(prev.notify),
      ...cleaned,
    });
  } else if (!prev.notify) {
    prev.notify = normalizeNotify(null);
  }
  prev.updatedAt = new Date().toISOString();
  store[sub] = prev;
  await writeStore(store);
  return prev;
}

export { DEFAULT_NOTIFY };
