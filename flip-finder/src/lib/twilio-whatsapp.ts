/**
 * Twilio WhatsApp sender for morning digests.
 * Uses REST (no SDK). Sandbox freeform works after the user
 * messages the sandbox number; production needs an approved template
 * (set TWILIO_WHATSAPP_CONTENT_SID optionally).
 */

export function twilioWhatsAppConfigured(): boolean {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID?.trim() &&
      process.env.TWILIO_AUTH_TOKEN?.trim() &&
      process.env.TWILIO_WHATSAPP_FROM?.trim(),
  );
}

/** Normalize to E.164 digits with leading +. Accepts +372..., 372..., spaces. */
export function normalizeWhatsAppTo(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const digits = trimmed.replace(/[^\d+]/g, "");
  const withPlus = digits.startsWith("+")
    ? `+${digits.slice(1).replace(/\D/g, "")}`
    : `+${digits.replace(/\D/g, "")}`;
  // E.164: + and 8–15 digits
  if (!/^\+[1-9]\d{7,14}$/.test(withPlus)) return null;
  return withPlus;
}

export function isValidWhatsAppTo(raw: string): boolean {
  return Boolean(normalizeWhatsAppTo(raw));
}

function whatsappAddress(e164OrPrefixed: string): string {
  const raw = e164OrPrefixed.trim();
  if (raw.toLowerCase().startsWith("whatsapp:")) return raw;
  const e164 = normalizeWhatsAppTo(raw);
  if (!e164) throw new Error("Vigane WhatsApp number.");
  return `whatsapp:${e164}`;
}

export type WhatsAppSendResult =
  | { ok: true; sid: string }
  | { ok: false; error: string; skipped?: boolean };

/**
 * Send a WhatsApp message via Twilio.
 * Body is used for sandbox / open session; if CONTENT_SID is set,
 * Twilio Content API template is preferred (Body ignored by Twilio).
 */
export async function sendWhatsAppMessage(input: {
  to: string;
  body: string;
}): Promise<WhatsAppSendResult> {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim() || "";
  const token = process.env.TWILIO_AUTH_TOKEN?.trim() || "";
  const fromRaw = process.env.TWILIO_WHATSAPP_FROM?.trim() || "";
  if (!sid || !token || !fromRaw) {
    return {
      ok: false,
      skipped: true,
      error: "Twilio WhatsApp pole seadistatud.",
    };
  }

  let to: string;
  let from: string;
  try {
    to = whatsappAddress(input.to);
    from = whatsappAddress(fromRaw);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Vigane number",
    };
  }

  const bodyText = input.body.slice(0, 1500);
  const contentSid = process.env.TWILIO_WHATSAPP_CONTENT_SID?.trim() || "";

  const params = new URLSearchParams();
  params.set("To", to);
  params.set("From", from);
  if (contentSid) {
    params.set("ContentSid", contentSid);
    // Single free-text variable for generic digest templates.
    params.set(
      "ContentVariables",
      JSON.stringify({ 1: bodyText.slice(0, 500) }),
    );
  } else {
    params.set("Body", bodyText);
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });
    const data = (await res.json()) as {
      sid?: string;
      message?: string;
      error_message?: string;
      code?: number;
    };
    if (!res.ok || !data.sid) {
      return {
        ok: false,
        error:
          data.error_message ||
          data.message ||
          `Twilio viga (${res.status})`,
      };
    }
    return { ok: true, sid: data.sid };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Twilio päring ebaõnnestus",
    };
  }
}

export function formatMorningWhatsAppDigest(input: {
  count: number;
  summary: string;
  topLines: string[];
  appUrl?: string;
}): string {
  const head = `Flip Finder · ${input.count} uut kuulutust`;
  const lines = input.topLines.slice(0, 5).map((l, i) => `${i + 1}. ${l}`);
  const link = input.appUrl ? `\n${input.appUrl}` : "";
  return [head, input.summary, ...lines].filter(Boolean).join("\n") + link;
}
