import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/** Domains we will attempt to fetch for listing text. */
export const ALLOWED_LISTING_HOST_SUFFIXES = [
  "zillow.com",
  "realtor.com",
  "redfin.com",
  "trulia.com",
  "homes.com",
  "realtor.ca",
  "facebook.com",
  "fb.me",
  "craigslist.org",
  "apartments.com",
  "kv.ee",
  "city24.ee",
  "render.ee",
  "kinnisvara24.ee",
  "okidoki.ee",
];

function hostAllowed(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^www\./, "");
  return ALLOWED_LISTING_HOST_SUFFIXES.some(
    (suffix) => host === suffix || host.endsWith(`.${suffix}`),
  );
}

function isPrivateIp(ip: string): boolean {
  if (ip === "127.0.0.1" || ip === "::1") return true;
  if (ip.startsWith("10.")) return true;
  if (ip.startsWith("192.168.")) return true;
  if (ip.startsWith("169.254.")) return true;
  if (ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80")) return true;
  const m = ip.match(/^172\.(\d+)\./);
  if (m) {
    const n = Number(m[1]);
    if (n >= 16 && n <= 31) return true;
  }
  return false;
}

export async function assertSafeListingUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new Error("Link ei ole kehtiv URL");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Lubatud on ainult http(s) lingid");
  }

  if (!hostAllowed(url.hostname)) {
    throw new Error(
      `Domeen pole lubatud. Proovi nt Zillow / Realtor / Redfin / kv.ee linki.`,
    );
  }

  const host = url.hostname;
  if (isIP(host)) {
    if (isPrivateIp(host)) throw new Error("Privaatne IP pole lubatud");
  } else {
    const records = await lookup(host, { all: true });
    if (!records.length) throw new Error("Domeeni ei õnnestunud lahendada");
    for (const rec of records) {
      if (isPrivateIp(rec.address)) {
        throw new Error("Link laheneb privaatsele aadressile");
      }
    }
  }

  return url;
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function metaContent(html: string, key: string): string | undefined {
  const patterns = [
    new RegExp(
      `<meta[^>]+(?:property|name)=["']${key}["'][^>]+content=["']([^"']+)["']`,
      "i",
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${key}["']`,
      "i",
    ),
  ];
  for (const pattern of patterns) {
    const m = html.match(pattern);
    if (m?.[1]) return m[1];
  }
  return undefined;
}

export type FetchedListing = {
  url: string;
  title: string;
  text: string;
};

export async function fetchListingText(rawUrl: string): Promise<FetchedListing> {
  const url = await assertSafeListingUrl(rawUrl);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);

  try {
    const response = await fetch(url.toString(), {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Flippifilter/1.0 (+educational flip underwriting; contact: local)",
        Accept: "text/html,application/xhtml+xml",
      },
    });

    if (!response.ok) {
      throw new Error(`Kuulutuse laadimine ebaõnnestus (${response.status})`);
    }

    const finalHost = new URL(response.url).hostname;
    if (!hostAllowed(finalHost)) {
      throw new Error("Redirect viis lubamatusse domeeni");
    }

    const html = (await response.text()).slice(0, 800_000);
    const title =
      metaContent(html, "og:title") ||
      html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() ||
      url.hostname;

    const description =
      metaContent(html, "og:description") ||
      metaContent(html, "description") ||
      "";

    const bodyText = stripHtml(html).slice(0, 40_000);
    const text = [
      `Source URL: ${response.url}`,
      `Title: ${title}`,
      description ? `Description: ${description}` : "",
      bodyText,
    ]
      .filter(Boolean)
      .join("\n");

    if (text.length < 40) {
      throw new Error(
        "Lingist ei saanud piisavalt teksti. Proovi PDF-i või teist kuulutust.",
      );
    }

    return { url: response.url, title, text };
  } finally {
    clearTimeout(timer);
  }
}
