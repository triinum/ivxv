import { createRequire } from "node:module";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { PushSubscriptionJSON } from "@/lib/user-store";

const require = createRequire(import.meta.url);
const webpush = require("web-push") as {
  generateVAPIDKeys: () => { publicKey: string; privateKey: string };
  setVapidDetails: (subject: string, publicKey: string, privateKey: string) => void;
  sendNotification: (
    subscription: PushSubscriptionJSON,
    payload: string,
    options?: { TTL?: number },
  ) => Promise<unknown>;
};

const DATA_DIR =
  process.env.WEB_DATA_DIR?.trim() ||
  path.join(process.cwd(), ".data");
const VAPID_FILE = path.join(DATA_DIR, "vapid.json");

type VapidKeys = { publicKey: string; privateKey: string };

async function loadOrCreateVapid(): Promise<VapidKeys> {
  const fromEnvPublic = process.env.VAPID_PUBLIC_KEY?.trim();
  const fromEnvPrivate = process.env.VAPID_PRIVATE_KEY?.trim();
  if (fromEnvPublic && fromEnvPrivate) {
    return { publicKey: fromEnvPublic, privateKey: fromEnvPrivate };
  }
  try {
    const raw = await readFile(VAPID_FILE, "utf8");
    const parsed = JSON.parse(raw) as VapidKeys;
    if (parsed.publicKey && parsed.privateKey) return parsed;
  } catch {
    /* create below */
  }
  const generated = webpush.generateVAPIDKeys();
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(VAPID_FILE, JSON.stringify(generated, null, 2), "utf8");
  return generated;
}

export async function getVapidPublicKey(): Promise<string> {
  const keys = await loadOrCreateVapid();
  return keys.publicKey;
}

export async function sendWebPush(
  subscription: PushSubscriptionJSON,
  payload: {
    title: string;
    body: string;
    url: string;
  },
): Promise<{ ok: boolean; error?: string }> {
  try {
    const keys = await loadOrCreateVapid();
    const subject =
      process.env.VAPID_SUBJECT?.trim() ||
      process.env.WEB_APP_URL?.trim() ||
      "mailto:alerts@flip-finder.local";
    webpush.setVapidDetails(subject, keys.publicKey, keys.privateKey);
    await webpush.sendNotification(subscription, JSON.stringify(payload), {
      TTL: 60 * 60 * 12,
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Push ebaõnnestus",
    };
  }
}

export function webPushConfigured(): boolean {
  return Boolean(
    process.env.VAPID_PUBLIC_KEY?.trim() &&
      process.env.VAPID_PRIVATE_KEY?.trim(),
  );
}
