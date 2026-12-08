const WAT = "Africa/Lagos";

/** ₦ from kobo. 200000 -> "₦2,000". */
export function naira(kobo: number): string {
  const whole = kobo / 100;
  return `₦${whole.toLocaleString("en-NG", { minimumFractionDigits: Number.isInteger(whole) ? 0 : 2, maximumFractionDigits: 2 })}`;
}

/** "Sat 14 Nov 2026" in West Africa Time. */
export function formatDay(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: WAT })
    .format(new Date(iso))
    .replace(",", "");
}

/** "6:00 PM" in West Africa Time. */
export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: WAT }).format(new Date(iso));
}

export const formatWhen = (iso: string) => `${formatDay(iso)}, ${formatTime(iso)}`;

/** "₦2,000 to ₦5,000", "₦2,000" or "Free". */
export function priceRange(type: "free" | "paid", prices: number[]): string {
  if (type === "free" || prices.length === 0) return "Free";
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max ? naira(min) : `${naira(min)} to ${naira(max)}`;
}
