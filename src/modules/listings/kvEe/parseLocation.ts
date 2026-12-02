const ASUM_HINTS: Array<{ match: RegExp; asum: string; linn: string; maakond: string }> = [
  { match: /mustamäe/i, asum: 'Mustamäe', linn: 'Tallinn', maakond: 'Harjumaa' },
  { match: /lasnamäe/i, asum: 'Lasnamäe', linn: 'Tallinn', maakond: 'Harjumaa' },
  { match: /õismäe|haabersti/i, asum: 'Haabersti', linn: 'Tallinn', maakond: 'Harjumaa' },
  { match: /pelgulinn/i, asum: 'Pelgulinn', linn: 'Tallinn', maakond: 'Harjumaa' },
  { match: /kitseküla/i, asum: 'Kitseküla', linn: 'Tallinn', maakond: 'Harjumaa' },
  { match: /kristiine/i, asum: 'Kristiine', linn: 'Tallinn', maakond: 'Harjumaa' },
  { match: /kesklinn.*tallinn|tallinn.*kesklinn/i, asum: 'Kesklinn', linn: 'Tallinn', maakond: 'Harjumaa' },
  { match: /annelinn/i, asum: 'Annelinn', linn: 'Tartu', maakond: 'Tartumaa' },
  { match: /\btartu\b/i, asum: 'Kesklinn', linn: 'Tartu', maakond: 'Tartumaa' },
  { match: /\btallinn\b/i, asum: 'Kesklinn', linn: 'Tallinn', maakond: 'Harjumaa' },
];

export interface ParsedLocation {
  address: string;
  asum: string;
  linn: string;
  maakond: string;
}

export function parseLocation(text: string, fallbackTitle: string): ParsedLocation {
  const hint = ASUM_HINTS.find((item) => item.match.test(text));
  const street =
    text.match(
      /([A-ZÄÖÜÕ][\wÄÖÜÕäöüõ\-]+\s+(?:tee|mnt|pst|tn|tänav)\s*\d+\w*)/i,
    )?.[1] ??
    fallbackTitle.split(/,|–|-/)[0]?.trim() ??
    'Teadmata aadress';

  return {
    address: street,
    asum: hint?.asum ?? 'Teadmata',
    linn: hint?.linn ?? 'Tallinn',
    maakond: hint?.maakond ?? 'Harjumaa',
  };
}
