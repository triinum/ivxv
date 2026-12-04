import { NextResponse } from "next/server";
import { resolveViewer } from "@/lib/auth";
import { isAllowedPushEndpoint } from "@/lib/safe-url";
import {
  updateUserPrefs,
  type PushSubscriptionJSON,
} from "@/lib/user-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await resolveViewer(request);
  if (!viewer) {
    return NextResponse.json({ error: "Logi esmalt sisse." }, { status: 401 });
  }
  let body: {
    subscription?: PushSubscriptionJSON | null;
    enabled?: boolean;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Vigane JSON" }, { status: 400 });
  }

  if (body.subscription) {
    const endpoint = body.subscription.endpoint?.trim() || "";
    if (!isAllowedPushEndpoint(endpoint)) {
      return NextResponse.json(
        { error: "Push endpoint pole lubatud." },
        { status: 400 },
      );
    }
    if (!body.subscription.keys?.p256dh || !body.subscription.keys?.auth) {
      return NextResponse.json(
        { error: "Push subscription keys puuduvad." },
        { status: 400 },
      );
    }
  }

  const updated = await updateUserPrefs(viewer.sub, {
    notify: {
      pushSubscription:
        body.subscription === undefined ? undefined : body.subscription,
      enabled:
        body.enabled === undefined
          ? body.subscription
            ? true
            : undefined
          : body.enabled,
    },
  });
  if (!updated) {
    return NextResponse.json({ error: "Kasutajat ei leitud." }, { status: 404 });
  }
  return NextResponse.json(
    {
      ok: true,
      pushEnabled: Boolean(updated.notify?.pushSubscription),
      notifyEnabled: Boolean(updated.notify?.enabled),
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}
