/** Default renovated €/m² comps by city for imported listings. */

export function defaultRenovatedSqmPriceEur(linn: string, asum: string): number {
  if (linn === 'Tartu') return asum === 'Kesklinn' ? 2900 : 2400;
  if (asum === 'Kesklinn' || asum === 'Pelgulinn') return 3600;
  if (asum === 'Kristiine' || asum === 'Kitseküla') return 3200;
  return 2800;
}

export function defaultTargetProfitEur(askingPriceEur: number): number {
  return Math.round(Math.max(12_000, askingPriceEur * 0.12));
}

export function inferRehabLevel(
  needsRenovation: boolean,
  askingPriceEur: number,
  areaSqm: number,
): 'light' | 'medium' | 'full' {
  if (!needsRenovation) return 'light';
  const perSqm = askingPriceEur / areaSqm;
  if (perSqm < 1800) return 'full';
  if (perSqm < 2600) return 'medium';
  return 'light';
}
