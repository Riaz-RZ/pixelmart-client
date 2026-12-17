/**
 * Display formatting helpers (plan tree `lib/format.ts`) — single place
 * for money/date rendering (AGENTS §3: no date libs, use `Intl`).
 */

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

/** `$19.00` — prices are server-provided numbers; never do math here. */
export function formatMoney(amount: number): string {
  return money.format(amount);
}

const dateShort = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

/** `Nov 5, 2026` from an ISO-8601 string. */
export function formatDate(iso: string): string {
  return dateShort.format(new Date(iso));
}
