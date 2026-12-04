import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ListingProfitTier } from "@flip-finder/shared";

export type StoredNotification = {
  id: string;
  listingId: string;
  createdAt: string;
  tier: ListingProfitTier;
  title: string;
  body: string;
  url: string;
  pros?: string[];
  cons?: string[];
  read: boolean;
  pushed: boolean;
};

type UserNotifyState = {
  items: StoredNotification[];
  notifiedListingIds: string[];
  lastDigestAt?: string;
  lastDigestSummary?: string;
};

type NotifyStore = Record<string, UserNotifyState>;

const DATA_DIR =
  process.env.WEB_DATA_DIR?.trim() ||
  path.join(process.cwd(), ".data");
const NOTIFY_FILE = path.join(DATA_DIR, "notifications.json");

async function readStore(): Promise<NotifyStore> {
  try {
    const raw = await readFile(NOTIFY_FILE, "utf8");
    return JSON.parse(raw) as NotifyStore;
  } catch {
    return {};
  }
}

async function writeStore(store: NotifyStore): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(NOTIFY_FILE, JSON.stringify(store, null, 2), "utf8");
}

function emptyState(): UserNotifyState {
  return { items: [], notifiedListingIds: [] };
}

export async function getNotifications(
  sub: string,
): Promise<UserNotifyState> {
  const store = await readStore();
  return store[sub] ?? emptyState();
}

export async function appendNotifications(
  sub: string,
  items: Omit<StoredNotification, "read" | "pushed">[],
  opts?: { digestSummary?: string },
): Promise<UserNotifyState> {
  const store = await readStore();
  const prev = store[sub] ?? emptyState();
  const now = new Date().toISOString();
  const incoming = items.map((item) => ({
    ...item,
    read: false,
    pushed: false,
  }));
  const notified = new Set(prev.notifiedListingIds);
  for (const item of incoming) notified.add(item.listingId);
  const next: UserNotifyState = {
    items: [...incoming, ...prev.items].slice(0, 100),
    notifiedListingIds: [...notified].slice(-500),
    lastDigestAt: incoming.length ? now : prev.lastDigestAt,
    lastDigestSummary:
      opts?.digestSummary ??
      (incoming.length
        ? `${incoming.length} uut kuulutust`
        : prev.lastDigestSummary),
  };
  store[sub] = next;
  await writeStore(store);
  return next;
}

export async function markNotificationPushed(
  sub: string,
  ids: string[],
): Promise<void> {
  const store = await readStore();
  const prev = store[sub];
  if (!prev) return;
  const set = new Set(ids);
  prev.items = prev.items.map((item) =>
    set.has(item.id) ? { ...item, pushed: true } : item,
  );
  store[sub] = prev;
  await writeStore(store);
}

export async function markNotificationsRead(sub: string): Promise<void> {
  const store = await readStore();
  const prev = store[sub];
  if (!prev) return;
  prev.items = prev.items.map((item) => ({ ...item, read: true }));
  store[sub] = prev;
  await writeStore(store);
}
