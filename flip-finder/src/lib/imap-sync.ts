import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { ingestInboundEmail, imapConfigured } from "@/lib/catalog";

function isPortalMail(from: string, subject: string, text: string): boolean {
  const hay = `${from}\n${subject}\n${text}`.toLowerCase();
  return (
    /idealista\.it/.test(hay) ||
    /immobiliare\.it/.test(hay) ||
    /da ristrutturare/.test(hay) ||
    /nuovo annuncio/.test(hay) ||
    /nuovo immobile/.test(hay)
  );
}

export async function syncImapMailbox(): Promise<{
  imported: number;
  skipped: number;
  scanned: number;
  method: "password";
  email: string;
}> {
  if (!imapConfigured()) {
    throw new Error(
      "IMAP pole seadistatud. Lisa saladused EAGENT_IMAP_HOST, EAGENT_IMAP_USER, EAGENT_IMAP_PASSWORD.",
    );
  }

  const host = process.env.EAGENT_IMAP_HOST!.trim();
  const user = process.env.EAGENT_IMAP_USER!.trim();
  const password = process.env.EAGENT_IMAP_PASSWORD!.trim();

  const client = new ImapFlow({
    host,
    port: 993,
    secure: true,
    auth: { user, pass: password },
    logger: false,
  });

  const bodies: string[] = [];
  try {
    await client.connect();
    const lock = await client.getMailboxLock("INBOX");
    try {
      const total =
        client.mailbox && typeof client.mailbox === "object"
          ? Number(client.mailbox.exists ?? 0)
          : 0;
      if (!total) {
        return {
          imported: 0,
          skipped: 0,
          scanned: 0,
          method: "password",
          email: user,
        };
      }
      const fromSeq = Math.max(1, total - 49);
      for await (const msg of client.fetch(`${fromSeq}:*`, { source: true })) {
        if (msg.source) bodies.push(msg.source.toString("utf8"));
      }
    } finally {
      lock.release();
    }
  } finally {
    await client.logout().catch(() => undefined);
  }

  let imported = 0;
  let skipped = 0;

  for (const raw of bodies) {
    const parsed = await simpleParser(raw);
    const text =
      parsed.text?.trim() ||
      (typeof parsed.html === "string" ? parsed.html : "") ||
      raw;
    const from =
      parsed.from?.text ||
      parsed.from?.value?.[0]?.address ||
      "unknown@imap";
    const subject = parsed.subject || "(ilma pealkirjata)";

    if (!isPortalMail(from, subject, text)) {
      skipped += 1;
      continue;
    }

    const id = `imap-${Buffer.from(`${from}|${subject}|${text.slice(0, 120)}`)
      .toString("base64url")
      .slice(0, 24)}`;

    const result = ingestInboundEmail({
      id,
      from,
      subject,
      text,
      html: typeof parsed.html === "string" ? parsed.html : undefined,
      source: "imap",
      receivedAt: parsed.date?.toISOString(),
    });
    if (result.listing) imported += 1;
    else skipped += 1;
  }

  return {
    imported,
    skipped,
    scanned: bodies.length,
    method: "password",
    email: user,
  };
}
