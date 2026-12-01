/**
 * Files invoices into the month folders: every charged website order Shopify
 * can still show (the last 60 days) and every issued or cancelled manual
 * invoice, as a PDF, unless it is filed already.
 *
 * Runs when the folders page is opened, and once a day from Vercel Cron, so an
 * order is filed well before it falls out of Shopify's 60-day window. A run
 * stops at its time budget; whatever is left goes in the next run, oldest
 * first, so the orders nearest that edge are always taken first.
 *
 * What a filed PDF is:
 *  - a website invoice: the copy the customer was emailed (same layout, same
 *    80% scale), filed once. If the order is refunded later, its status in the
 *    folder changes; the invoice itself stands, and the refund is a credit note.
 *  - a manual invoice: as its PDF download, filed again whenever it changes
 *    (a correction, marked paid, cancelled), over the old copy.
 */
import { adminConfigured, listChargedInvoicesSince, type Invoice } from "@/lib/admin/orders";
import { invoiceFilename, invoiceHtml } from "@/lib/admin/invoice-html";
import { listManualInvoices, manualInvoicesAvailable } from "@/lib/admin/invoices/store";
import { manualInvoiceHtml, toInvoice as manualToInvoice } from "@/lib/admin/invoices/render";
import type { ManualInvoice } from "@/lib/admin/invoices/types";
import { invoiceIssues } from "@/lib/email/order-email";
import { withPdfRenderer } from "@/lib/pdf";
import { archiveAvailable, fileInvoice, filedIndex, getEntry, releaseLock, saveEntry, takeLock } from "./store";
import { indiaDate, type ArchiveEntry, type FilingReport } from "./types";

/** A day inside Shopify's 60, so an order at the very edge isn't half-read. */
const WINDOW_DAYS = 59;

const ORDER_STATUS: Record<string, string> = {
  paid: "Paid",
  partially_refunded: "Part refunded",
  refunded: "Refunded",
};

interface Candidate {
  entry: Omit<ArchiveEntry, "size" | "filedAt">;
  html: () => string;
  scale: number;
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

function figures(inv: Invoice) {
  const t = inv.totals;
  return { taxable: t.taxable, cgst: t.cgst, sgst: t.sgst, igst: t.igst, total: t.gross };
}

function websiteCandidate(inv: Invoice, financialStatus: string): Candidate {
  const date = indiaDate(inv.createdAt);
  return {
    entry: {
      id: `web-${inv.orderNumber}`,
      kind: "website",
      number: inv.invoiceNumber,
      href: `/admin/invoice/${inv.orderNumber}`,
      date,
      month: date.slice(0, 7),
      buyer: inv.billTo.name || inv.customer.name,
      gstin: inv.billTo.gstin ?? inv.customer.gstin,
      placeOfSupply: inv.placeOfSupply,
      ...figures(inv),
      status: ORDER_STATUS[financialStatus] ?? financialStatus,
      filename: invoiceFilename(inv),
      version: "1",
    },
    html: () => invoiceHtml(inv),
    // As attached to the order email: at 80% an order of up to three lines
    // is one A4 page.
    scale: 0.8,
  };
}

function manualCandidate(mi: ManualInvoice): Candidate {
  const inv = manualToInvoice(mi);
  return {
    entry: {
      id: `mi-${mi.id}`,
      kind: "manual",
      number: mi.number,
      href: `/admin/invoices/${mi.id}`,
      date: mi.date,
      month: mi.date.slice(0, 7),
      buyer: mi.client.company || mi.client.contactName,
      gstin: mi.client.gstin || null,
      placeOfSupply: inv.placeOfSupply,
      ...figures(inv),
      status: mi.status === "cancelled" ? "Cancelled" : "Issued",
      filename: invoiceFilename(inv),
      version: `${mi.status}|${mi.updatedAt}`,
    },
    html: () => manualInvoiceHtml(mi),
    scale: 1,
  };
}

/** What could be filed now, and what is held back for a person to fix. */
async function candidates(report: FilingReport): Promise<Candidate[]> {
  const out: Candidate[] = [];
  if (adminConfigured) {
    try {
      const since = new Date(Date.now() - WINDOW_DAYS * 86_400_000).toISOString();
      for (const { invoice, financialStatus } of await listChargedInvoicesSince(since)) {
        // The same checks that keep an invoice out of the order email: an
        // invoice that isn't right doesn't go to the accountant either.
        const issues = invoiceIssues(invoice);
        if (issues.length) {
          report.held.push({
            label: `Order ${invoice.orderName}`,
            href: `/admin/invoice/${invoice.orderNumber}`,
            reason: issues.join("; "),
          });
          continue;
        }
        out.push(websiteCandidate(invoice, financialStatus));
      }
    } catch (e) {
      report.errors.push(`Could not read orders from Shopify: ${message(e)}`);
    }
  }
  if (manualInvoicesAvailable) {
    try {
      for (const mi of await listManualInvoices()) {
        if (mi.status !== "draft" && mi.number) out.push(manualCandidate(mi));
      }
    } catch (e) {
      report.errors.push(`Could not read the manual invoices: ${message(e)}`);
    }
  }
  return out;
}

export async function fileDueInvoices({ budgetMs }: { budgetMs: number }): Promise<FilingReport> {
  const report: FilingReport = { filed: 0, updated: 0, remaining: 0, held: [], errors: [] };
  if (!archiveAvailable) {
    report.errors.push("Invoice folders are not set up on this deployment.");
    return report;
  }
  const started = Date.now();
  const lock = await takeLock();
  if (!lock) return { ...report, busy: true };

  try {
    const all = await candidates(report);
    const filed = await filedIndex();

    // Already filed, but its status moved on (an order refunded): the entry
    // changes, the PDF doesn't.
    for (const c of all) {
      const f = filed.get(c.entry.id);
      if (!f || f.v !== c.entry.version || f.s === c.entry.status) continue;
      try {
        const old = await getEntry(c.entry.id);
        if (old) {
          await saveEntry({ ...old, status: c.entry.status }, f);
          report.updated++;
        }
      } catch (e) {
        report.errors.push(`Invoice ${c.entry.number}: ${message(e)}`);
      }
    }

    const due = all
      .filter((c) => filed.get(c.entry.id)?.v !== c.entry.version)
      .sort((a, b) => a.entry.date.localeCompare(b.entry.date));
    if (!due.length) return report;

    let tried = 0;
    try {
      await withPdfRenderer(async (render) => {
        for (const c of due) {
          if (Date.now() - started > budgetMs) break;
          tried++;
          try {
            const pdf = await render(c.html(), { scale: c.scale });
            await fileInvoice({ ...c.entry, size: pdf.length, filedAt: new Date().toISOString() }, pdf, filed.get(c.entry.id));
            report.filed++;
          } catch (e) {
            report.errors.push(`Invoice ${c.entry.number}: ${message(e)}`);
          }
        }
      });
    } catch (e) {
      report.errors.push(`Could not start the PDF maker: ${message(e)}`);
    }
    report.remaining = due.length - tried;
    return report;
  } finally {
    await releaseLock(lock).catch(() => undefined);
  }
}
