import {
  formatEuro,
  formatPct,
  matchListingsForNotify,
  notifyBodyForMatch,
  notifyInsightsForMatch,
  notifyPushBodyForMatch,
  notifyTitleForMatch,
  wishSummary,
} from "@flip-finder/shared";
import { getInboxListings, imapConfigured } from "@/lib/catalog";
import { syncImapMailbox } from "@/lib/imap-sync";
import {
  appendNotifications,
  getNotifications,
  markNotificationPushed,
} from "@/lib/notify-store";
import {
  formatMorningWhatsAppDigest,
  sendWhatsAppMessage,
  twilioWhatsAppConfigured,
} from "@/lib/twilio-whatsapp";
import { listUsers, updateUserPrefs } from "@/lib/user-store";
import { sendWebPush } from "@/lib/web-push";

function appBase(): string {
  return (
    process.env.WEB_APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_WEB_APP_URL?.trim() ||
    "http://127.0.0.1:43123"
  ).replace(/\/$/, "");
}

export type MorningScanResult = {
  synced: boolean;
  imap?: {
    imported: number;
    skipped: number;
    scanned: number;
  };
  imapError?: string;
  usersScanned: number;
  notificationsCreated: number;
  pushesSent: number;
  whatsappSent: number;
  digests: Array<{
    sub: string;
    email: string;
    count: number;
    summary: string;
    whatsapp?: string;
  }>;
};

export async function runMorningScan(opts?: {
  syncImap?: boolean;
}): Promise<MorningScanResult> {
  const shouldSync = opts?.syncImap !== false;
  let synced = false;
  let imap:
    | { imported: number; skipped: number; scanned: number }
    | undefined;
  let imapError: string | undefined;

  if (shouldSync && imapConfigured()) {
    try {
      const result = await syncImapMailbox();
      synced = true;
      imap = {
        imported: result.imported,
        skipped: result.skipped,
        scanned: result.scanned,
      };
    } catch (err) {
      imapError = err instanceof Error ? err.message : "IMAP sync ebaõnnestus";
    }
  }

  const listings = getInboxListings();
  const users = await listUsers();
  const base = appBase();
  let notificationsCreated = 0;
  let pushesSent = 0;
  let whatsappSent = 0;
  const digests: MorningScanResult["digests"] = [];
  let usersScanned = 0;

  for (const user of users) {
    const notify = user.notify;
    if (!notify?.enabled || !user.savedWish) continue;
    usersScanned += 1;

    const state = await getNotifications(user.sub);
    const already = new Set(state.notifiedListingIds);

    const matches = matchListingsForNotify(listings, user.savedWish, {
      minTier: notify.minTier ?? "good",
    }).filter((row) => !already.has(row.listing.id));

    if (!matches.length) {
      await updateUserPrefs(user.sub, {
        notify: { ...notify, lastScanAt: new Date().toISOString() },
      });
      continue;
    }

    const createdAt = new Date().toISOString();
    const items = matches.slice(0, 20).map((row) => {
      const listingId = row.listing.id;
      const insights = notifyInsightsForMatch(row);
      return {
        id: `n-${user.sub.slice(0, 12)}-${listingId}`.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64),
        listingId,
        createdAt,
        tier: row.tier,
        title: notifyTitleForMatch(row),
        body: notifyBodyForMatch(row),
        url: `${base}/objekt/${encodeURIComponent(listingId)}?rent=${row.rentPerM2 || 0}`,
        pros: insights.pros,
        cons: insights.cons,
      };
    });

    const wishBits = wishSummary(user.savedWish).join(", ");
    const summary = `${items.length} uut: ${items
      .slice(0, 3)
      .map((i) => i.title)
      .join("; ")}${items.length > 3 ? "…" : ""} (${wishBits || "salvestatud otsing"})`;

    await appendNotifications(user.sub, items, { digestSummary: summary });
    notificationsCreated += items.length;

    let whatsappStatus: string | undefined;

    if (notify.pushSubscription) {
      const top = matches[0]!;
      const push = await sendWebPush(notify.pushSubscription, {
        title: `Flip Finder · ${items.length} uut kuulutust`,
        body: `${notifyTitleForMatch(top)} · ${
          top.netYield != null ? formatPct(top.netYield) : "—"
        } · ${formatEuro(top.listing.price)}. ${notifyPushBodyForMatch(top)}`,
        url: items[0]!.url,
      });
      if (push.ok) {
        pushesSent += 1;
        await markNotificationPushed(
          user.sub,
          items.map((i) => i.id),
        );
      }
    }

    if (
      notify.whatsappEnabled &&
      notify.whatsappTo &&
      twilioWhatsAppConfigured()
    ) {
      const topLines = matches.slice(0, 5).map((row) => {
        const y =
          row.netYield != null ? formatPct(row.netYield) : "neto n/a";
        return `${row.listing.address} · ${formatEuro(row.listing.price)} · ${y}`;
      });
      const body = formatMorningWhatsAppDigest({
        count: items.length,
        summary,
        topLines,
        appUrl: `${base}/postkast`,
      });
      const wa = await sendWhatsAppMessage({
        to: notify.whatsappTo,
        body,
      });
      if (wa.ok) {
        whatsappSent += 1;
        whatsappStatus = "sent";
      } else {
        whatsappStatus = wa.error;
      }
    } else if (notify.whatsappEnabled && !twilioWhatsAppConfigured()) {
      whatsappStatus = "Twilio seadistamata";
    }

    digests.push({
      sub: user.sub,
      email: user.alertEmail || user.email,
      count: items.length,
      summary,
      whatsapp: whatsappStatus,
    });

    await updateUserPrefs(user.sub, {
      notify: { ...notify, lastScanAt: new Date().toISOString() },
    });
  }

  return {
    synced,
    imap,
    imapError,
    usersScanned,
    notificationsCreated,
    pushesSent,
    whatsappSent,
    digests,
  };
}
