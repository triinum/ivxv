import { NextResponse } from "next/server";
import { resolveViewer } from "@/lib/auth";
import {
  getNotifications,
  markNotificationsRead,
} from "@/lib/notify-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const viewer = await resolveViewer(request);
  if (!viewer) {
    return NextResponse.json({ error: "Logi esmalt sisse." }, { status: 401 });
  }
  const state = await getNotifications(viewer.sub);
  return NextResponse.json(
    {
      items: state.items,
      lastDigestAt: state.lastDigestAt ?? null,
      lastDigestSummary: state.lastDigestSummary ?? null,
      unread: state.items.filter((i) => !i.read).length,
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  const viewer = await resolveViewer(request);
  if (!viewer) {
    return NextResponse.json({ error: "Logi esmalt sisse." }, { status: 401 });
  }
  let body: { action?: string };
  try {
    body = (await request.json()) as { action?: string };
  } catch {
    body = {};
  }
  if (body.action === "mark-read") {
    await markNotificationsRead(viewer.sub);
  }
  const state = await getNotifications(viewer.sub);
  return NextResponse.json(
    {
      items: state.items,
      lastDigestAt: state.lastDigestAt ?? null,
      lastDigestSummary: state.lastDigestSummary ?? null,
      unread: state.items.filter((i) => !i.read).length,
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}
