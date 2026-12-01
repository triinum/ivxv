import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type StoredUser = {
  sub: string;
  email: string;
  name: string;
  provider: "google" | "cursor";
  /** Idealista / Immobiliare alert address (defaults to login email). */
  alertEmail: string;
  updatedAt: string;
};

const DATA_DIR =
  process.env.WEB_DATA_DIR?.trim() ||
  path.join(process.cwd(), ".data");
const USERS_FILE = path.join(DATA_DIR, "users.json");

type Store = Record<string, StoredUser>;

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
