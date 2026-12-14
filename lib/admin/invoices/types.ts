/**
 * Manual tax invoices: sales made outside the website (a bulk order on
 * WhatsApp, a hotel paying by bank transfer), invoiced from /admin/invoices.
 *
 * The body is a quotation's: the same client, lines, discounts and delivery,
 * so the GST maths is lib/admin/quotes/calc.ts and an accepted quote turns
 * into an invoice without retyping. What makes it an invoice is the number,
 * given when it is issued, and how it was paid.
 *
 * Numbering. Website orders are invoiced under their Shopify order number, so
 * manual invoices run in a series of their own, MI/<financial year>/0001,
 * which can never collide with them. GST asks for consecutive numbers within a
 * series, so a number is given only when the invoice is issued (a draft has
 * none and can be deleted), and an issued invoice can be cancelled but never
 * deleted: the series has no gaps.
 */
import type { QuoteClient, QuoteInput, QuoteLine } from "@/lib/admin/quotes/types";
import { emptyQuote, financialYear } from "@/lib/admin/quotes/types";

export type InvoiceStatus = "draft" | "issued" | "cancelled";

/**
 * Who the sale is to. D2C: a person, as on the website. B2B: a business,
 * whose invoice adds the supplier's full address, the B2B terms and the bank
 * details for payment. Saved invoices from before the choice existed (and new
 * ones until it is made) follow the buyer: a GSTIN makes it B2B.
 */
export type InvoiceChannel = "d2c" | "b2b";

export function invoiceIsB2B(inv: { channel?: InvoiceChannel; client: { gstin: string } }): boolean {
  return inv.channel ? inv.channel === "b2b" : Boolean((inv.client.gstin ?? "").trim());
}

export const INVOICE_STATUSES: { value: InvoiceStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "issued", label: "Issued" },
  { value: "cancelled", label: "Cancelled" },
];

export const PAYMENT_MODES = [
  "Bank transfer",
  "UPI",
  "Cash",
  "Card",
  "Cheque",
  "Payment link",
  "Credit (to be paid)",
] as const;

export interface ManualInvoice {
  id: string;
  /** MI/26-27/0001 once issued; "" while a draft. */
  number: string;
  status: InvoiceStatus;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  issuedAt?: string;
  cancelledAt?: string;
  /** Invoice date, YYYY-MM-DD. */
  date: string;
  /** D2C or B2B; unset, a buyer with a GSTIN makes it B2B (invoiceIsB2B). */
  channel?: InvoiceChannel;
  client: QuoteClient;
  deliverTo: string;
  pricesIncludeGst: boolean;
  lines: QuoteLine[];
  extraDiscount: QuoteInput["extraDiscount"];
  delivery: number;
  /** The buyer's PO, an order number, or the quotation it came from. */
  reference: string;
  paymentMode: string;
  paid: boolean;
  /** Printed under the totals: payment terms and the like. (B2B invoices
   *  print the bank details by themselves.) */
  notes: string;
  /** The quotation it was made from, if any. */
  fromQuote?: string;
}

/** What the editor sends to be saved. Server-owned fields are filled there. */
export type ManualInvoiceInput = Omit<
  ManualInvoice,
  "id" | "number" | "status" | "createdAt" | "updatedAt" | "createdBy" | "issuedAt" | "cancelledAt"
> & { id?: string };

/** Empty: what it used to say (exchanges as at quinthome.in/shipping) is now
 *  in the terms printed on every invoice. Notes are for payment terms and
 *  bank details. */
export const DEFAULT_INVOICE_NOTES = "";

export function emptyInvoice(): ManualInvoiceInput {
  const q = emptyQuote();
  return {
    date: q.date,
    client: q.client,
    deliverTo: "",
    pricesIncludeGst: true,
    lines: [],
    extraDiscount: { type: "percent", value: 0 },
    delivery: 0,
    reference: "",
    paymentMode: "Bank transfer",
    paid: true,
    notes: DEFAULT_INVOICE_NOTES,
  };
}

export function invoiceNumber(fy: string, n: number): string {
  return `MI/${fy}/${String(n).padStart(4, "0")}`;
}

export { financialYear };
