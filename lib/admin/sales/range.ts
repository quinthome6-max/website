/**
 * The date windows the Sales page offers, in India time, each with the window
 * of equal length just before it for the "vs previous" figures.
 *
 * 60 days is the ceiling: the store's Admin token reads orders from the last
 * 60 days only (Shopify's read_all_orders is not granted), so a longer window
 * would quietly come back short. For the same reason the 60-day view has no
 * previous period to compare against.
 */
export const PRESETS = [
  { key: "today", label: "Today", days: 1 },
  { key: "7d", label: "7 days", days: 7 },
  { key: "14d", label: "14 days", days: 14 },
  { key: "30d", label: "30 days", days: 30 },
  { key: "60d", label: "60 days", days: 60 },
] as const;

export interface SalesRange {
  key: string;
  label: string;
  days: number;
  /** YYYY-MM-DD, India time, inclusive. */
  since: string;
  until: string;
  /** The window before, or null when it would reach past 60 days. */
  prev: { since: string; until: string } | null;
}

export function istToday(): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

export function shiftDay(ymd: string, days: number): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Every date from since to until, inclusive. */
export function daysBetween(since: string, until: string): string[] {
  const out: string[] = [];
  for (let d = since; d <= until && out.length < 400; d = shiftDay(d, 1)) out.push(d);
  return out;
}

export function salesRange(key?: string): SalesRange {
  const p = PRESETS.find((x) => x.key === key) ?? PRESETS[3];
  const until = istToday();
  const since = shiftDay(until, -(p.days - 1));
  const prevUntil = shiftDay(since, -1);
  const prevSince = shiftDay(prevUntil, -(p.days - 1));
  return {
    key: p.key,
    label: p.label,
    days: p.days,
    since,
    until,
    prev: p.days * 2 <= 60 ? { since: prevSince, until: prevUntil } : null,
  };
}
