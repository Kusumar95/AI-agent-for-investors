export function formatBid(value: number | undefined): string {
  if (value === undefined) return "—";
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

export function formatOptional(value: string | number | undefined): string {
  if (value === undefined) return "—";
  return String(value);
}
