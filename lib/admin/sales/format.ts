// Number formats for the Sales page, usable on the server and in the browser.

export type Kind = "money" | "count" | "pct" | "x" | "text" | "date";

export const money = (n: number | null | undefined) =>
  n == null ? "—" : `${n < 0 ? "−" : ""}₹${Math.round(Math.abs(n)).toLocaleString("en-IN")}`;

/** ₹1.2L, ₹3.4k: for chart axes and tight spaces, as the CRM shows them. */
export function moneyShort(n: number): string {
  const a = Math.abs(n);
  const s = n < 0 ? "−₹" : "₹";
  if (a >= 1e7) return `${s}${(a / 1e7).toFixed(2).replace(/\.?0+$/, "")} Cr`;
  if (a >= 1e5) return `${s}${(a / 1e5).toFixed(2).replace(/\.?0+$/, "")}L`;
  if (a >= 1e3) return `${s}${(a / 1e3).toFixed(1).replace(/\.0$/, "")}k`;
  return `${s}${Math.round(a)}`;
}

export const count = (n: number | null | undefined) =>
  n == null ? "—" : Math.round(n).toLocaleString("en-IN");

export const pct = (n: number | null | undefined) =>
  n == null || !Number.isFinite(n) ? "—" : `${n.toFixed(Math.abs(n) < 10 ? 1 : 0)}%`;

export const times = (n: number | null | undefined) =>
  n == null || !Number.isFinite(n) ? "—" : `${n.toFixed(2)}×`;

export function format(kind: Kind, v: number | string | null | undefined): string {
  if (v == null) return "—";
  if (kind === "date" && typeof v === "string") return dateTime(v);
  if (typeof v === "string") return v;
  switch (kind) {
    case "money": return money(v);
    case "count": return count(v);
    case "pct": return pct(v);
    case "x": return times(v);
    default: return String(v);
  }
}

const DAY = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", timeZone: "UTC" });
export const shortDate = (ymd: string) => DAY.format(new Date(`${ymd.slice(0, 10)}T00:00:00Z`));

const DT = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
/** "30 Nov, 2:05 pm" in India time, from an ISO timestamp. */
export const dateTime = (iso: string) => DT.format(new Date(iso));
