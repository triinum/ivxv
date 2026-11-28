import { matchRegion } from "./regions";
import type { Wish } from "./types";

/** Default ceiling when user says "odav" / cheap without a number. */
export const CHEAP_MAX_PRICE = 120_000;

/** Cap wish text so regex work stays linear. */
export const MAX_WISH_CHARS = 500;

function toNumber(raw: string): number | undefined {
  const n = Number(raw.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : undefined;
}

/** Amount like 300 000 or 18,5 — requires thousand groups or plain digits. */
const AMOUNT = String.raw`(\d{1,3}(?:[.\s]\d{3})+(?:[.,]\d{1,2})?|\d{1,8}(?:[.,]\d{1,2})?)`;

export function parseWish(raw: string): Wish {
  const text = raw.trim().slice(0, MAX_WISH_CHARS);
  const wish: Wish = { raw: text };
  if (!text) return wish;

  const maxPrice = text.match(
    new RegExp(
      String.raw`(?:kuni|fino\s+a|max|fino|alla|under)\s{1,5}${AMOUNT}\s{0,3}(?:€|eur|euro)?`,
      "i",
    ),
  );
  if (maxPrice) wish.maxPrice = toNumber(maxPrice[1]);

  const minArea = text.match(
    new RegExp(
      String.raw`(?:vähemalt|almeno|min)\s{1,5}${AMOUNT}\s{0,3}(?:m²|m2|m|mq)`,
      "i",
    ),
  );
  if (minArea) wish.minArea = toNumber(minArea[1]);

  const rent = text.match(
    new RegExp(
      String.raw`(?:üür|affitto|rent)\s{1,5}${AMOUNT}\s{0,3}(?:€|eur)?(?:\s{0,2}\/\s{0,2}|\s{0,3})(?:m²|m2|m|mq)`,
      "i",
    ),
  );
  if (rent) wish.rentPerM2 = toNumber(rent[1]);

  const roomRange = text.match(
    /(\d{1,2})\s*[–\-]\s*(\d{1,2})\s*(?:tuba|locali|stanze|camere)/i,
  );
  const roomSingle = text.match(/(\d{1,2})\s*(?:tuba|locali|stanze|camere)/i);
  if (roomRange) {
    wish.roomsMin = toNumber(roomRange[1]);
    wish.roomsMax = toNumber(roomRange[2]);
  } else if (roomSingle) {
    const n = toNumber(roomSingle[1]);
    wish.roomsMin = n;
    wish.roomsMax = n;
  }

  if (
    /\b(odav|odavad|odavat|odava|cheap|economico|economici|low\s*budget|soodne|soodsad)\b/i.test(
      text,
    )
  ) {
    wish.cheap = true;
    if (wish.maxPrice == null) wish.maxPrice = CHEAP_MAX_PRICE;
  }

  if (
    /\b(renoveeri|renoveerida|renoveerimiseks|renoveerimist|remont|remontida|ristruttur|da\s+ristrutturare|to\s+renovate|flip)\b/i.test(
      text,
    )
  ) {
    wish.renovate = true;
  }

  const region = matchRegion(text);
  if (region) {
    wish.region = region;
    wish.location = region;
  } else {
    // "Milano, kuni…" — first comma segment as location
    const first = text.split(",")[0]?.trim();
    if (
      first &&
      !/^(leia|otsi|cerca|kuni|vähemalt|üür|fino|almeno|affitto|max|min|odav|renoveeri|pind|\d)/i.test(
        first,
      ) &&
      first.length < 48
    ) {
      wish.location = first
        .replace(/^(leia|otsi|cerca)\s+/i, "")
        .replace(/\s+(odav|pind|korter|maja|immobile).*$/i, "")
        .trim();
    }
  }

  return wish;
}

/** Human-readable chips for the UI. */
export function wishSummary(wish: Wish): string[] {
  const bits: string[] = [];
  if (wish.region || wish.location) bits.push(wish.region || wish.location!);
  if (wish.maxPrice != null) {
    bits.push(
      wish.cheap && wish.maxPrice === CHEAP_MAX_PRICE
        ? `odav ≤ ${wish.maxPrice.toLocaleString("et-EE")} €`
        : `≤ ${wish.maxPrice.toLocaleString("et-EE")} €`,
    );
  } else if (wish.cheap) bits.push("odav");
  if (wish.minArea != null) bits.push(`≥ ${wish.minArea} m²`);
  if (wish.roomsMin != null || wish.roomsMax != null) {
    if (
      wish.roomsMin != null &&
      wish.roomsMax != null &&
      wish.roomsMin !== wish.roomsMax
    ) {
      bits.push(`${wish.roomsMin}–${wish.roomsMax} tuba`);
    } else {
      bits.push(`${wish.roomsMin ?? wish.roomsMax} tuba`);
    }
  }
  if (wish.rentPerM2 != null) bits.push(`üür ${wish.rentPerM2} €/m²`);
  if (wish.renovate) bits.push("renoveerimiseks");
  return bits;
}
