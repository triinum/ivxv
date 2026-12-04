import { parseWish } from "./parse-wish";
import type { NotifyMinTier } from "./notify-match";
import type { Wish } from "./types";

export type WishPresetId = "flip" | "reno" | "rent";

export type WishPreset = {
  id: WishPresetId;
  label: string;
  /** One-line Estonian blurb for UI. */
  description: string;
  /** Seed query fed through parseWish. */
  query: string;
  minTier: NotifyMinTier;
};

export const WISH_PRESETS: WishPreset[] = [
  {
    id: "flip",
    label: "Flip",
    description: "Edasimüük pärast reno — hea neto + flip-puhver",
    query: "Itaalia flip, kuni 200 000 €, da ristrutturare",
    minTier: "good",
  },
  {
    id: "reno",
    label: "Reno",
    description: "Odavad da ristrutturare objektid eelarvega",
    query: "Odavat da ristrutturare Itaalias, kuni 120 000 €",
    minTier: "ok",
  },
  {
    id: "rent",
    label: "Üür",
    description: "Positiivne cash flow ja neto tootlus",
    query: "Milano või Roma üüriks, vähemalt 50 m², 2 tuba",
    minTier: "good",
  },
];

export function getWishPreset(id: WishPresetId): WishPreset | undefined {
  return WISH_PRESETS.find((p) => p.id === id);
}

/** Build wish + query + notify floor from a preset (optional location override). */
export function applyWishPreset(
  id: WishPresetId,
  opts?: { locationHint?: string },
): { preset: WishPreset; query: string; wish: Wish; minTier: NotifyMinTier } {
  const preset = getWishPreset(id);
  if (!preset) {
    throw new Error(`Tundmatu preset: ${id}`);
  }
  let query = preset.query;
  const hint = opts?.locationHint?.trim();
  if (hint) {
    query = `${hint}, ${preset.query.replace(/^Itaalia\s+/i, "")}`;
  }
  const wish = parseWish(query);
  if (id === "flip" || id === "reno") {
    wish.renovate = true;
    wish.cheap = wish.cheap ?? true;
  }
  if (id === "rent") {
    wish.renovate = false;
  }
  return { preset, query, wish, minTier: preset.minTier };
}
