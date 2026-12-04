const euro = new Intl.NumberFormat("et-EE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

const euroExact = new Intl.NumberFormat("et-EE", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const pct = new Intl.NumberFormat("et-EE", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatEuro(n: number, exact = false): string {
  return (exact ? euroExact : euro).format(n);
}

export function formatPct(n: number): string {
  return pct.format(n);
}

export function formatArea(n: number): string {
  return `${n.toLocaleString("et-EE")} m²`;
}

export function formatRooms(n: number): string {
  return `${n} ${n === 1 ? "tuba" : "tuba"}`;
}

export function emptyDash(value: string | number | null | undefined): string {
  if (value == null || value === "") return "—";
  return String(value);
}
