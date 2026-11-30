/**
 * The date windows the Sales page offers, in India time: the agency CRM's
 * presets (7, 14, 30, 90 days), today, and any custom range. Each comes with
 * the window of equal length just before it, for the "vs previous" figures.
 *
 * Shopify is the one limit: the store's Admin token reads orders from the
 * last 60 days only (read_all_orders is not granted). Meta has no such limit.
 * shopWindow() trims a window to what Shopify can answer, and every view that
 * mixes the two trims both, so a ROAS is never sales over 60 days against
 * spend over 90.
 */
export const PRESETS = [
  { key: "today", label: "Today", days: 1 },
  { key: "7d", label: "7 days", days: 7 },
  { key: "14d", label: "14 days", days: 14 },
  { key: "30d", label: "30 days", days: 30 },
  { key: "90d", label: "90 days", days: 90 },
] as const;

/** Shopify answers for orders placed on or after today minus this many days. */
export const SHOPIFY_DAYS = 60;

export interface Window {
  /** YYYY-MM-DD, India time, inclusive. */
  since: string;
  until: string;
  days: number;
}

export interface SalesRange extends Window {
  /** A preset key, or "custom". */
  key: string;
  label: string;
  prev: Window;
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

export const dayCount = (since: string, until: string) =>
  Math.round((Date.parse(until) - Date.parse(since)) / 86400000) + 1;

/** Every date from since to until, inclusive. */
export function daysBetween(since: string, until: string): string[] {
  const out: string[] = [];
  for (let d = since; d <= until && out.length < 400; d = shiftDay(d, 1)) out.push(d);
  return out;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const FMT = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const longDate = (ymd: string) => FMT.format(new Date(`${ymd}T00:00:00Z`));

function withPrev(key: string, label: string, since: string, until: string): SalesRange {
  const days = dayCount(since, until);
  const prevUntil = shiftDay(since, -1);
  return { key, label, since, until, days, prev: { since: shiftDay(prevUntil, -(days - 1)), until: prevUntil, days } };
}

/** The window asked for in the URL: a preset, or from/to dates. */
export function salesRange(q: { range?: string; from?: string; to?: string }): SalesRange {
  const today = istToday();
  if (q.range === "custom" && q.from && q.to && DATE.test(q.from) && DATE.test(q.to)) {
    const until = q.to > today ? today : q.to;
    const since = q.from > until ? until : q.from;
    // A year is plenty and keeps a typo from asking Meta for a decade.
    const floor = shiftDay(until, -365);
    return withPrev("custom", "Custom", since < floor ? floor : since, until);
  }
  const p = PRESETS.find((x) => x.key === q.range) ?? PRESETS[3];
  return withPrev(p.key, p.label, shiftDay(today, -(p.days - 1)), today);
}

/**
 * The part of a window Shopify can answer for, and its previous window only
 * when that too lies inside Shopify's reach.
 */
export function shopWindow(r: SalesRange): { win: Window; prev: Window | null; trimmed: boolean } {
  const floor = shiftDay(istToday(), -(SHOPIFY_DAYS - 1));
  const since = r.since < floor ? floor : r.since;
  const until = r.until < floor ? floor : r.until;
  const win = { since, until, days: dayCount(since, until) };
  const prevUntil = shiftDay(since, -1);
  const prevSince = shiftDay(prevUntil, -(win.days - 1));
  return {
    win,
    prev: prevSince >= floor ? { since: prevSince, until: prevUntil, days: win.days } : null,
    trimmed: since !== r.since || until !== r.until,
  };
}
