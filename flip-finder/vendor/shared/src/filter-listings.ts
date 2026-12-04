import { regionOfListing } from "./regions";
import type { Listing, Wish } from "./types";

export function filterInbox(listings: Listing[], wish: Wish): Listing[] {
  return listings
    .filter((listing) => {
      const region =
        listing.region || regionOfListing(listing.address, listing.city);

      if (wish.region) {
        const want = wish.region.toLowerCase();
        const hay = `${listing.address} ${listing.city} ${region ?? ""}`.toLowerCase();
        if (!hay.includes(want) && region?.toLowerCase() !== want) return false;
      } else if (wish.location) {
        const loc = wish.location.toLowerCase();
        const hay = `${listing.address} ${listing.city} ${region ?? ""}`.toLowerCase();
        if (!hay.includes(loc)) return false;
      }

      if (wish.maxPrice != null && listing.price > wish.maxPrice) return false;
      if (wish.minArea != null && listing.area < wish.minArea) return false;
      if (wish.roomsMin != null && listing.rooms < wish.roomsMin) return false;
      if (wish.roomsMax != null && listing.rooms > wish.roomsMax) return false;

      if (wish.renovate && listing.needsRenovation === false) return false;

      return true;
    })
    .sort((a, b) => {
      // Prefer renovation candidates when asked
      if (wish.renovate) {
        const ar = a.needsRenovation ? 0 : 1;
        const br = b.needsRenovation ? 0 : 1;
        if (ar !== br) return ar - br;
      }
      // Prefer cheaper when "odav"
      if (wish.cheap) return a.price - b.price;
      return a.price - b.price;
    });
}
