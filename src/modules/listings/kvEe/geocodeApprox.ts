/** Approximate pin coordinates for Estonian districts (no external geocoder). */

const COORDS: Record<string, { lat: number; lng: number }> = {
  'Tallinn|Mustamäe': { lat: 59.4, lng: 24.69 },
  'Tallinn|Lasnamäe': { lat: 59.44, lng: 24.84 },
  'Tallinn|Haabersti': { lat: 59.415, lng: 24.65 },
  'Tallinn|Pelgulinn': { lat: 59.434, lng: 24.713 },
  'Tallinn|Kitseküla': { lat: 59.416, lng: 24.734 },
  'Tallinn|Kristiine': { lat: 59.422, lng: 24.715 },
  'Tallinn|Kesklinn': { lat: 59.437, lng: 24.753 },
  'Tallinn|Teadmata': { lat: 59.437, lng: 24.753 },
  'Tartu|Annelinn': { lat: 58.377, lng: 26.762 },
  'Tartu|Kesklinn': { lat: 58.38, lng: 26.725 },
  'Tartu|Teadmata': { lat: 58.38, lng: 26.725 },
};

export function geocodeApprox(linn: string, asum: string): { lat: number; lng: number } {
  return (
    COORDS[`${linn}|${asum}`] ??
    COORDS[`${linn}|Teadmata`] ??
    COORDS['Tallinn|Kesklinn']
  );
}
