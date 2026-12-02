/** Display helpers — no business formulas. */

export function formatEur(amountEur: number): string {
  return new Intl.NumberFormat('et-EE', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(amountEur);
}

export function formatAreaSqm(areaSqm: number): string {
  return `${areaSqm} m²`;
}

export function formatScore(score: number): string {
  return Math.round(score).toString();
}

export function rehabLabel(level: string): string {
  if (level === 'light') return 'Kerge';
  if (level === 'medium') return 'Keskmine';
  if (level === 'full') return 'Täis';
  return level;
}
