/**
 * Invoice folders: every tax invoice, from the website and the manual MI/
 * series, filed as a PDF under the month it is dated in, so a month goes to
 * the accountant as one download.
 *
 * Why the PDFs are kept rather than made on demand: the Shopify connection
 * reads only the last 60 days of orders, so a website invoice has to be filed
 * while its order can still be read. Once filed, it stays.
 *
 * Pure and free of server imports: the month page's download buttons use it
 * in the browser.
 */

export type ArchiveKind = "website" | "manual";

export interface ArchiveEntry {
  /** "web-1012" for website order 1012, "mi-<id>" for a manual invoice. */
  id: string;
  kind: ArchiveKind;
  /** As printed on the invoice: "1012", "MI/26-27/0001". */
  number: string;
  /** Where the invoice opens in the admin. */
  href: string;
  /** Invoice date in India, YYYY-MM-DD. */
  date: string;
  /** The folder, YYYY-MM. */
  month: string;
  buyer: string;
  gstin: string | null;
  placeOfSupply: string;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
  /** "Paid", "Refunded", "Issued", "Cancelled": as it stood when last checked. */
  status: string;
  /** Download name, without ".pdf". */
  filename: string;
  /** Bytes. */
  size: number;
  /** What the PDF was made from; when it changes, the invoice is filed again. */
  version: string;
  filedAt: string;
}

/** What the filing run reports back to the page. */
export interface FilingReport {
  /** Another run (another tab, the daily job) holds the lock. */
  busy?: boolean;
  /** PDFs made this run. */
  filed: number;
  /** Entries whose status changed without a new PDF (an order refunded). */
  updated: number;
  /** Still to file; the page runs again while this is above zero. */
  remaining: number;
  /** Website orders the invoice can't be made for until someone fixes them. */
  held: { label: string; href: string; reason: string }[];
  errors: string[];
}

export const isMonth = (s: string): boolean => /^\d{4}-(0[1-9]|1[0-2])$/.test(s);

const MONTH_NAME = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
const MONTH_SHORT = new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "UTC" });

/** "2026-11" → "November 2026". */
export const monthLabel = (m: string): string => MONTH_NAME.format(new Date(`${m}-01T00:00:00Z`));
/** "2026-11" → "Nov". */
export const monthShort = (m: string): string => MONTH_SHORT.format(new Date(`${m}-01T00:00:00Z`));

/** The Indian financial year a month falls in: "2026-11" → "2026-27". */
export function financialYearOf(m: string): string {
  const [y, mo] = m.split("-").map(Number);
  const start = mo >= 4 ? y : y - 1;
  return `${start}-${String(start + 1).slice(2)}`;
}

/** A moment as its calendar date in India, YYYY-MM-DD. */
export const indiaDate = (iso: string): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(iso));

/** A cancelled invoice stays in its folder, but counts for nothing. */
export const counts = (e: ArchiveEntry): boolean => e.status !== "Cancelled";

/** Oldest first, website and manual together, the order a register is read in. */
export function byDate(a: ArchiveEntry, b: ArchiveEntry): number {
  return a.date.localeCompare(b.date) || a.number.localeCompare(b.number, "en", { numeric: true });
}

/** Quoted, and never read as a formula when the file is opened. */
function cell(v: string | number | null): string {
  const s = v === null ? "" : String(v);
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * The month's register, one row per invoice, with what a GST return needs.
 * A cancelled invoice is listed at zero, as in the manual invoices' export.
 */
export function archiveCsv(entries: ArchiveEntry[]): string {
  const head = ["invoice_no", "type", "date", "status", "buyer", "buyer_gstin", "place_of_supply", "taxable_value", "cgst", "sgst", "igst", "total", "file"];
  const rows = [...entries].sort(byDate).map((e) => {
    const z = counts(e) ? 1 : 0;
    return [
      e.number,
      e.kind === "website" ? "Website" : "Manual",
      e.date,
      e.status,
      e.buyer,
      e.gstin,
      e.placeOfSupply,
      e.taxable * z,
      e.cgst * z,
      e.sgst * z,
      e.igst * z,
      e.total * z,
      `${e.filename}.pdf`,
    ].map(cell).join(",");
  });
  return [head.join(","), ...rows].join("\r\n") + "\r\n";
}
