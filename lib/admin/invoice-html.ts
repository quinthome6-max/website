import type { Invoice, InvoiceCustomer } from "./orders";
import { SUPPLIER, supplierAddressLines, supplierGaps, supplierStreetLines, type BankLine } from "./supplier";
import { amountInWords } from "./words";
import { richLine, typedLines } from "./doc-text";
import { giftDisplayTitle } from "@/lib/cart-gift";

/**
 * Renders a tax invoice as self-contained HTML — no external CSS or fonts, so
 * it prints identically from a browser and converts to PDF unchanged.
 *
 * Laid out to match the invoice the store already issues, so the switch is
 * invisible to customers and to whoever files the returns.
 */

/**
 * The wordmark, inlined as a data URI.
 *
 * The invoice is a single self-contained file — it is served from a route,
 * printed to PDF, and may be saved or emailed on. A <img src="/images/..."> in
 * any of those places renders as a broken icon once the file leaves the site,
 * so the mark travels inside the document.
 */
export const LOGO_DATA_URI =
  "data:image/svg+xml;base64,PHN2ZyBmaWxsPSIjM2EzNTMyIiBpZD0iTGF5ZXJfMSIgZGF0YS1uYW1lPSJMYXllciAxIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjIzNyAxMTE1IDI1MjYgOTMzIj4gPGc+IDxwYXRoIGQ9Ik03MjIuNzYsMTU4MC44OWMyNy44NS0zMS42Myw0Ny4yLTY3LjU2LDU3Ljk3LTEwNy45NCwxMC44NS00MC4zLDEwLjQzLTgxLjg2LTEuMTctMTI0LjY5LTE2LjY2LTU0Ljk0LTQ3LjU0LTk5LjE5LTkyLjYzLTEzMi44NS00NS4xOC0zMy43NC05NS41Ny01MC41Ni0xNTEuMjctNTAuNTYtMjEuNjIsMC00My40MSwyLjk0LTY1LjQ1LDguNzUtNjYuMTMsMjAuNzgtMTE1Ljk0LDYwLjE2LTE0OS40MiwxMTguMjEtMzMuNDksNTcuOTctNDIuMDcsMTIxLjc0LTI1LjkxLDE5MS4xNSwxNC45OCw1My4yNiw0NS42LDk2LjkyLDkxLjcxLDEzMSw0Ni4xOSwzNC4wNyw5OC42MSw1MS4xNSwxNTcuMTYsNTEuMTUsMjAuMDIsMCw0MC4zOS0yLjM2LDYxLjE3LTYuOSwyNC40OC03LjkxLDQ2Ljk1LTE4LjY4LDY3LjMxLTMyLjM5LDEwLjQzLDEyLjQ1LDE5LjM1LDI1Ljc0LDI2Ljg0LDM5Ljg4aDg3LjMzYy0xNS40LTMyLjgxLTM2LjYtNjEuMTctNjMuNjEtODQuODFaTTU1OS4zNywxNjQwLjcxYy0yMi40NiwwLTQ0LTUuMy02NC42MS0xNS45LTIwLjUzLTEwLjYtMzkuMTItMjQuODItNTUuNzgtNDIuNjYsMjYuMTYtMjQuMTUsNTYuMzctMzYuMTgsOTAuNDQtMzYuMTgsMjIuNDYsMCw0NC4wOCw1LjMsNjQuODcsMTUuOSwyMC43OCwxMC42LDM5Ljg4LDI0LjQsNTcuMzgsNDEuNDgtMjcuMDEsMjQuOS01Ny44LDM3LjM2LTkyLjMsMzcuMzZaTTY4Ny44NCwxNTU1LjMyYy00MS4xNC0yNC45OS04NS4yMy0zNy40NC0xMzIuMjYtMzcuNDRzLTkzLjEzLDEzLjk3LTEzNS45Niw0MS44MWMtMjIuNDYtMjkuOTUtMzguMjgtNjIuMTgtNDcuMzctOTYuNjctOS4xNy0zNi4xOC0xMS45NS03Mi44Ni04LjQxLTExMC4xMywzLjUzLTM3LjE5LDE0LjU1LTcwLDMzLjA3LTk4LjUyLDE4LjQyLTI4LjQ0LDQ1LjYtNDcuNyw4MS4zNi01Ny43MiwxMC4zNS0yLjQ0LDIwLjc4LTMuNywzMS4yMS0zLjcsMjkuNDUsMCw1Ny41NSw4LjgzLDg0LjEzLDI2LjUsMjYuNjcsMTcuNjcsNDkuNDcsMzkuOCw2OC42NSw2Ni4zOCwxOS4wOSwyNi42NywzMi42NCw1NC4yNyw0MC41NSw4Mi45NiwxNyw2NC40NSwxMi4wMywxMjYuNjItMTQuOTgsMTg2LjUzWiIvPiA8cGF0aCBkPSJNMTM0MC41NiwxMTczLjE1Yy04Ljc3LDExLjI1LTE0LjU2LDI1LjQtMTQuNTYsNDAuNzlsLS4xNywxMS4zNGMtLjE3LDIuNzMtLjI1LDUuNjMtLjMzLDguNjF2MjM5Ljg2YzAsMTMwLjQtNjEuNDgsMTk2LjQyLTE4NC41OSwxOTguMDgtNzguMTEsMC0xMzEuMzktMjcuMDYtMTU5Ljc3LTgxLjE3LTEyLTIzLTE3LjIxLTQ4LjktMTcuMjEtNzQuNzF2LTI2Ni4wOWwtLjUtMzUuOTFjMC0xNS4zOS01Ljc5LTI5LjU0LTE0LjU2LTQwLjc5aDEwMS42Yy04Ljc3LDExLjI1LTE0LjU2LDI1LjQtMTQuNTYsNDAuNzlsLS41LDM1djIxMi40OGMwLDU4LjA4LDkuNTIsMTAxLjk0LDI4LjU1LDEzMS42NCwxOC45NSwyOS42Miw0OS41Niw0NC40Myw5MS42Nyw0NC40M3M3My43Mi0xNC4zMSw5Ny4yMi00Mi45NGMyMy41LTI4LjYzLDM1LjI1LTcxLjE2LDM1LjI1LTEyNy41OHYtMjE3LjExbC0uMjUtMTUuNDctLjI1LTIwLjQ0YzAtMTUuMzktNS43OS0yOS41NC0xNC41Ni00MC43OWg2Ny41MloiLz4gPGc+IDxwYXRoIGQ9Ik0xNjE3LjMxLDEyMTMuOTRjMC0xNS4zOSw1Ljc5LTI5LjU0LDE0LjU2LTQwLjc5aC0xMDEuNmM4Ljg1LDExLjI1LDE0LjU2LDI1LjQsMTQuNTYsNDAuNzl2NDEwLjk3YzAsMTUuMzktNS43MSwyOS41NC0xNC41Niw0MC43OWgxMDEuNmMtOC43Ny0xMS4yNS0xNC41Ni0yNS40LTE0LjU2LTQwLjc5di00MTAuOTdaIi8+IDxwYXRoIGQ9Ik0yMTk5Ljc1LDExNzMuMTVoLTY2Ljg1YzkuMDIsMTEuNDIsMTQuODEsMjUuODEsMTQuODEsNDEuMzdsLjA4LDQwMS41NC0yMjIuNTctNDQyLjkxaC05NC45OWM4Ljg1LDExLjI1LDE0LjU2LDI1LjQsMTQuNTYsNDAuNzl2NDEwLjk3YzAsMTUuMzktNS43MSwyOS41NC0xNC41Niw0MC43OWg2NS44NmMtOC44NS0xMS4yNS0xNC40OC0yNS40LTE0LjQ4LTQwLjc5di0zNzguNzhsMjEwLjk5LDQxOS41N2g5Mi41OXMuMjUtNDQzLjUuNS00NTkuOTJjMS42OS0xMi4xOCw2Ljc2LTIzLjM5LDE0LjA2LTMyLjYzWiIvPiA8cGF0aCBkPSJNMjcxMy4wNSwxMTczLjE1aC0zNzMuODJ2NDQuNTdjMTEuMTItOC42NywyNS4wNy0xNC40LDQwLjI1LTE0LjU0aDEwOS41MWMuNTgsMy40Ny45MSw3LjEyLjkxLDEwLjc2djQxMC45N2MwLDE1LjM5LTUuNzEsMjkuNTQtMTQuNTYsNDAuNzloMTAxLjYxYy04Ljc3LTExLjI1LTE0LjU2LTI1LjQtMTQuNTYtNDAuNzl2LTQxMC45N2MwLTMuNjQuMzMtNy4yOC45OS0xMC43Nmg3Mi45OGM5LjQ4LDAsMjguMTkuMzQsNDQuNzYuNjksMTEuOTIsMS43NCwyMi44NCw2LjgxLDMxLjg4LDEzLjg1di0xMy4xM3MuMDYsMCwuMDYsMHYtMzEuNDRaIi8+IDwvZz4gPC9nPiA8Zz4gPHBhdGggZD0iTTEwOTEuMTcsMTgyOC45MmgyNy4xM3MwLDE2NC41NywwLDE2NC41N2gtMjcuMTNzMC0xNjQuNTcsMC0xNjQuNTdaTTExMDQuNDcsMTg5Ny44NmgxMDIuOTRzMCwyNC40MSwwLDI0LjQxaC0xMDIuOTRzMC0yNC40MSwwLTI0LjQxWk0xMTk2LjI0LDE4MjguOTJoMjcuMzlzMCwxNjQuNTcsMCwxNjQuNTdoLTI3LjM5czAtMTY0LjU3LDAtMTY0LjU3WiIvPiA8cGF0aCBkPSJNMTMxNS45MywxOTc1LjI0Yy0xMy4zLTE1LjM1LTE5Ljk1LTM2LjY5LTE5Ljk1LTY0LjAzLDAtMjcuMzQsNi42OS00OC43OCwyMC4wOC02NC4yOSwxMy4zOS0xNS41MiwzMS4zNC0yMy4yNyw1My44Ny0yMy4yNywyMS4xLDAsMzguNjUsNy44OCw1Mi42NywyMy42NSwxNC4wMSwxNS43NywyMS4wMSwzNy4wNywyMS4wMSw2My45MSwwLDI3LjM0LTYuNjEsNDguNjgtMTkuODIsNjQuMDMtMTMuMjEsMTUuMzUtMzEuMTYsMjMuMDMtNTMuODYsMjMuMDMtMjIuNywwLTQwLjctNy42Ny01NC0yMy4wM1pNMTMzNS43NSwxODY1LjE1Yy04LjI1LDExLjA3LTEyLjM3LDI2LjQyLTEyLjM3LDQ2LjA1LDAsMTkuNjIsNC4xMiwzNC44NSwxMi4zNyw0NS42Nyw4LjI1LDEwLjgyLDE5LjY0LDE2LjIzLDM0LjE4LDE2LjIzLDE0LjUzLDAsMjUuODktNS40MSwzNC4wNC0xNi4yMyw4LjE2LTEwLjgyLDEyLjIzLTI2LjA0LDEyLjIzLTQ1LjY3LDAtMTkuNjMtNC4wOC0zNC45OC0xMi4yMy00Ni4wNS04LjE2LTExLjA3LTE5LjUxLTE2LjYxLTM0LjA0LTE2LjYxLTE0LjU1LDAtMjUuOTQsNS41My0zNC4xOCwxNi42MVoiLz4gPHBhdGggZD0iTTE2MTUuNywxOTU3LjVsNTYuOTMtMTI4LjU4aDM1LjkxczAsMTY0LjU3LDAsMTY0LjU3aC0yNi4wN3MwLTEyNS4zMSwwLTEyNS4zMWwtNTMuNzMsMTI1LjMxaC0zMi45OHMtNTIuNjctMTI1LjMxLTUyLjY3LTEyNS4zMXYxMjUuMzFzLTI3LjEzLDAtMjcuMTMsMHYtMTY0LjU3czM3LjI0LDAsMzcuMjQsMGw1NS42LDEyOC41OCwzLjE5LDExLjA3LDMuNzItMTEuMDdaIi8+IDxwYXRoIGQ9Ik0xNzg1LjE0LDE4MjguOTJoMTIzLjY5czAsMjQuMTYsMCwyNC4xNmgtOTYuNTZzMCw0Ni4wNCwwLDQ2LjA0aDkyLjU3czAsMjQuNDEsMCwyNC40MWgtOTIuNTdzMCw0NS41NCwwLDQ1LjU0aDk2LjU2czAsMjQuNDEsMCwyNC40MWgtMTIzLjY5czAtMTY0LjU3LDAtMTY0LjU3WiIvPiA8L2c+IDwvc3ZnPg==";

/**
 * Name for the saved file, used both as the document title and as the
 * Content-Disposition filename.
 *
 * Browsers seed the "Save as PDF" filename from the document title, so this is
 * what turns a folder of "Tax-Invoice.pdf" into something identifiable without
 * opening each one. Punctuation in a customer's name is stripped rather than
 * escaped, because a slash or a colon breaks the download on some platforms.
 */
export function invoiceFilename(inv: Invoice): string {
  // NFC, not NFKD: decomposing splits Devanagari and other Indic scripts into
  // base letters plus combining marks, and the mark class is not \p{L}, so a
  // name like "राज कुमार" would lose its vowel signs. Composed form keeps each
  // character whole, and the class filter still removes anything — a slash, a
  // colon — that breaks a download on some platforms.
  const customer = (inv.billTo.name || inv.customer.name || "")
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}\p{M}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");
  // A manual invoice is numbered MI/26-27/0001; a slash can't go in a file name.
  return ["Tax-Invoice", inv.invoiceNumber.replace(/\//g, "-"), customer].filter(Boolean).join("-");
}

const esc = (v: unknown): string =>
  String(v ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string
  );

/** ₹ with two decimals and Indian grouping — invoices show paise. */
const money = (n: number): string =>
  `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const DATE_FMT = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit", month: "short", year: "numeric",
  timeZone: "Asia/Kolkata",
});

function partyBlock(title: string, c: InvoiceCustomer): string {
  const lines = [
    ...c.addressLines,
    [c.city, c.zip].filter(Boolean).join(", "),
    [c.province, c.country].filter(Boolean).join(", "),
  ].filter(Boolean);
  return `<div class="party">
    <h3>${esc(title)}</h3>
    <p class="name">${esc(c.name)}</p>
    ${lines.map((l) => `<p>${esc(l)}</p>`).join("")}
    ${c.phone ? `<p>Phone: ${esc(c.phone)}</p>` : ""}
    ${c.email ? `<p>Email: ${esc(c.email)}</p>` : ""}
    ${c.gstin ? `<p class="gstin">GSTIN: ${esc(c.gstin)}</p>` : ""}
  </div>`;
}

/**
 * The B2B sales terms, in the owner's words: first pasted into an invoice's
 * notes on 1 Dec 2026, now printed on every B2B invoice (a buyer with a
 * GSTIN) beside the general terms, as one section in two parts. Where the
 * two differ (48 hours to report transit damage here, 3 days there), both
 * stand as the owner wrote them.
 */
const B2B_TERMS: { label: string; text: string }[] = [
  { label: "Payment terms", text: "Payment shall be made as per the agreed payment terms mentioned on this invoice. Any credit facility, if approved, shall be subject to prior written agreement with Quint Home." },
  { label: "Delivery & inspection", text: "The buyer shall inspect the goods upon delivery and notify Quint Home in writing of any visible transit damage, shortage or discrepancy within 48 hours of receipt, along with supporting photographs or videos." },
  { label: "Returns & exchanges", text: "All B2B sales are final. Goods once sold shall not be accepted for return or exchange unless the product is defective, damaged in transit or supplied incorrectly, subject to verification and applicable law." },
  { label: "Product warranty", text: "Electrical and electronic products, including waterless aroma diffusers, are covered only under the applicable product warranty, if any, as communicated at the time of purchase. Warranty does not cover damage caused by mishandling, misuse, unauthorised repairs, improper voltage or normal wear and tear." },
  { label: "Fragrance oils & consumables", text: "Fragrance oils, reed diffuser solutions and other consumable products are non-returnable once opened, used or tampered with, except in cases of verified manufacturing defects or incorrect supply." },
  { label: "Product usage", text: "Buyers must follow the product instructions and safety guidelines provided with the products. Quint Home shall not be responsible for damage resulting from improper installation, handling, storage or use contrary to the supplied instructions." },
  { label: "Title & ownership", text: "Ownership of the goods shall transfer to the buyer upon receipt of full payment, subject to applicable law." },
  { label: "Resale", text: "The buyer shall ensure that products are stored, displayed and sold in their original packaging and with the supplied product information and safety instructions intact." },
  { label: "Taxes", text: "GST has been charged at the applicable rates. Any applicable tax adjustments shall be made in accordance with GST laws." },
];

/**
 * Printed on every tax invoice, as the owner sent them on 1 Dec 2026. They
 * repeat quinthome.in/shipping, so a change to one is a change to both: the
 * report window (3 days of delivery) and the 12-month warranty match it.
 * A business buyer gets one more: bulk or trade prices are not the "sale"
 * that the site's returns page excludes.
 */
function invoiceTerms(b2b: boolean): string[] {
  return [
    "No cancellations or refunds once an order is placed. Damaged or defective items are exchanged, not refunded.",
    `Please inspect your order on delivery. Report any item that arrives damaged or defective within 3 days of delivery to ${SUPPLIER.email} with your order number and a clear photo.`,
    "Exchanged items must be returned in original packaging with all accessories, within 3 days of the exchange being authorised.",
    "Diffusers carry a 12-month limited warranty from the invoice date against manufacturing defects. Fragrance oils are not covered. The warranty is void for misuse, accidents, unauthorised repair, or use of diluted, water-based or non-Quint Home oils.",
    ...(b2b
      ? ["Units bought at bulk or trade prices keep the same damage and defect exchange and the same diffuser warranty. The exclusion of promotional and clearance sale items does not apply to them."]
      : []),
    "Fragrance oils are for diffuser use only – not for ingestion or direct skin application. Store bottles out of reach of children.",
    "Full policy: www.quinthome.in/shipping",
    "Subject to Mumbai jurisdiction. E. & O.E.",
  ];
}

/**
 * The notes without bank details the invoice already prints in their own
 * block: staff paste them into the notes as well, and they came out twice.
 * Only a line that repeats a printed detail (or their heading) is dropped.
 */
function withoutBankLines(notes: string[], bank: BankLine[] | undefined): string[] {
  if (!bank?.length) return notes;
  const key = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}\p{M}]/gu, "");
  const printed = new Set(["bankdetails", "bankdetailsforpayment", ...bank.map((l) => key(l.label + l.value))]);
  return notes.filter((l) => !printed.has(key(l)));
}

export interface InvoiceHtmlOptions {
  autoPrint?: boolean;
  /** The word across the items. Website orders are paid, so "paid" is the
   *  default; a manual invoice can be unpaid ("none"), a draft or cancelled. */
  stamp?: "paid" | "draft" | "cancelled" | "none";
  /** Label for the second reference in the header: "Order No." on website
   *  orders, "Reference" on a manual invoice (a PO number, a quote). */
  orderLabel?: string;
  /** Printed under the totals: payment terms, bank details. One per line. */
  notes?: string;
  /** The supplier's street lines for a business buyer. Read on the server
   *  when left out; the invoice editor's preview, drawn in the browser where
   *  they can't be read, is handed them by its page. */
  supplierStreet?: string[];
  /** A sale to a business. Left out, a buyer with a GSTIN is one (website
   *  orders); a manual invoice says which it is (D2C or B2B). */
  b2b?: boolean;
  /** Bank details for payment, printed on a B2B invoice. Only manual
   *  invoices pass them: website orders are paid at checkout. An empty list
   *  means they should print but aren't set on this server. */
  bank?: BankLine[];
}

export function invoiceHtml(inv: Invoice, opts: InvoiceHtmlOptions = {}): string {
  const gaps = supplierGaps();
  const stamp = opts.stamp ?? "paid";
  const stampWord = { paid: "PAID", draft: "DRAFT", cancelled: "CANCELLED", none: "" }[stamp];
  const inter = inv.interState;
  // A sale to a business (B2B) carries the supplier's full registered address
  // and the B2B terms; everyone else's shows the city. Unless told, a buyer
  // with a GSTIN is a business.
  const b2b = opts.b2b ?? Boolean(inv.billTo.gstin || inv.customer.gstin);
  const bank = b2b ? opts.bank : undefined;
  const noteLines = withoutBankLines(typedLines(opts.notes ?? ""), bank);
  const street = b2b ? (opts.supplierStreet ?? supplierStreetLines()) : [];

  // Only the columns that apply: CGST+SGST inside the state, IGST outside.
  const taxHeads = inter
    ? `<th class="num">IGST</th>`
    : `<th class="num">CGST</th><th class="num">SGST</th>`;

  const rows = inv.lines
    .map((l) => {
      // A ₹0 line is the complimentary bottle. Labelling it says plainly why
      // the row is free, which is what a courier claim or an assessing officer
      // needs to see — a bare zero looks like an error.
      const isGift = l.tax.gross === 0;
      // The gift ships from a duplicate product called "Terrain Free"; the
      // customer chose Terrain, and the Complimentary badge beside it already
      // says the rest.
      const shown = isGift ? giftDisplayTitle(l.title) : l.title;
      const name = l.variantTitle && l.variantTitle !== "Default Title"
        ? `<span class="item">${esc(shown)} <span class="variant">· ${esc(l.variantTitle)}</span></span>`
        : `<span class="item">${esc(shown)}</span>`;
      const taxCells = inter
        ? `<td class="num">${money(l.tax.igst)}</td>`
        : `<td class="num">${money(l.tax.cgst)}</td><td class="num">${money(l.tax.sgst)}</td>`;
      return `<tr>
        <td>${name}${l.unclassified ? ` <span class="flag">HSN unconfirmed</span>` : ""}${
          isGift ? ` <span class="gift">Complimentary</span>` : ""
        }</td>
        <td class="hsn">${esc(l.hsn)}</td>
        <td class="num">${l.quantity}</td>
        <td class="num">${money(isGift ? l.listPrice : l.unitPrice)}</td>
        <td class="num">${money(l.tax.taxable)}</td>
        <td class="num">${isGift ? "—" : `${l.tax.ratePercent}%`}</td>
        ${taxCells}
        <td class="num">${l.discount > 0 ? "−" + money(l.discount) : money(0)}</td>
        <td class="num strong">${isGift ? "Free" : money(l.tax.gross)}</td>
      </tr>`;
    })
    .join("");

  const shippingRow = inv.shipping
    ? `<tr>
        <td>Shipping</td><td class="hsn">—</td><td class="num">1</td>
        <td class="num">${money(inv.shipping.gross)}</td>
        <td class="num">${money(inv.shipping.taxable)}</td>
        <td class="num">${inv.shipping.ratePercent}%</td>
        ${inter
          ? `<td class="num">${money(inv.shipping.igst)}</td>`
          : `<td class="num">${money(inv.shipping.cgst)}</td><td class="num">${money(inv.shipping.sgst)}</td>`}
        <td class="num">${money(0)}</td>
        <td class="num strong">${money(inv.shipping.gross)}</td>
      </tr>`
    : "";

  const totalTaxCells = inter
    ? `<td class="num">${money(inv.totals.igst)}</td>`
    : `<td class="num">${money(inv.totals.cgst)}</td><td class="num">${money(inv.totals.sgst)}</td>`;

  const qty = inv.lines.reduce((t, l) => t + l.quantity, 0);

  // Tax grouped by rate (candles are 5%, everything else 18%), so a mixed
  // order shows each rate rather than one label over the lot.
  const rateMap = new Map<number, { rate: number; cgst: number; sgst: number; igst: number }>();
  for (const t of [...inv.lines.map((l) => l.tax), ...(inv.shipping ? [inv.shipping] : [])]) {
    if (t.gst === 0) continue;
    const r = rateMap.get(t.ratePercent) ?? { rate: t.ratePercent, cgst: 0, sgst: 0, igst: 0 };
    r.cgst += t.cgst;
    r.sgst += t.sgst;
    r.igst += t.igst;
    rateMap.set(t.ratePercent, r);
  }
  const taxByRate = [...rateMap.values()].sort((a, b) => b.rate - a.rate);

  return `<!doctype html><html lang="en"><head><meta charset="utf-8" />
<title>${esc(invoiceFilename(inv))}</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Literata:opsz,wght@7..72,400;7..72,500;7..72,600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
<style>
  /* Brand tokens, copied from app/globals.css rather than imported: this file
     is served standalone and printed, so it cannot rely on the site's
     stylesheet being present. */
  :root{
    --white:#ffffff; --stardust:#eee4d8; --stardust-soft:#f5efe6; --ivory:#faf8f3;
    --aerial:#77918d; --aerial-deep:#5a7370; --verdant:#293329;
    --clay:#c15a27; --clay-deep:#6a2e0c;
    --charcoal:#3a3532; --charcoal-soft:#6a625e;
    --rule:#e6dfd2; --rule-soft:#efe9dd;
  }
  *{box-sizing:border-box}
  body{font-family:'Inter',ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;
       font-size:12.5px;line-height:1.55;color:var(--charcoal);margin:0;padding:34px 30px;
       background:var(--white);-webkit-font-smoothing:antialiased}
  .sheet{max-width:860px;margin:0 auto}
  .serif{font-family:'Literata',Georgia,'Times New Roman',serif}

  .printhint{border-left-color:var(--aerial)}
  .warn{background:var(--stardust-soft);border-left:2px solid var(--clay);
        padding:10px 14px;margin-bottom:20px;font-size:11.5px;color:var(--charcoal)}

  /* Masthead — the wordmark leads, on the warm ground the site uses. */
  .masthead{display:flex;justify-content:space-between;align-items:center;gap:34px;
            background:var(--stardust-soft);border:1px solid var(--rule);
            padding:24px 28px}
  /* flex-start: stretched across the column, the SVG would centre itself. */
  .brand{display:flex;flex-direction:column;align-items:flex-start;gap:14px}
  /* viewBox cropped to the artwork's measured bounds (getBBox), so the mark
     fills its box instead of floating in the source file's 3000x3000 canvas.
     Height is fixed and width follows the 2.9:1 ratio. */
  .logo{height:62px;width:auto;display:block}
  .doctype{align-self:stretch;font-family:'Literata',Georgia,serif;font-size:23px;font-weight:400;
           letter-spacing:-0.01em;margin:0;color:var(--charcoal);
           padding-top:13px;border-top:1px solid var(--rule)}
  .supplier{text-align:right;font-size:11.5px;max-width:290px;line-height:1.65}
  .supplier .name{font-family:'Literata',Georgia,serif;font-weight:600;font-size:15px;
                  margin:0 0 5px;color:var(--charcoal)}
  .supplier p{margin:0;color:var(--charcoal-soft)}
  .supplier .gstin{margin-top:8px;font-weight:600;color:var(--charcoal);
                   letter-spacing:.02em}

  /* Meta strip */
  .meta{display:grid;grid-template-columns:repeat(3,1fr);gap:0;
        border:1px solid var(--rule);border-top:none}
  .meta div{padding:11px 14px;border-right:1px solid var(--rule)}
  .meta div:nth-child(3n){border-right:none}
  .meta dt{font-size:8.5px;text-transform:uppercase;letter-spacing:.18em;
           color:var(--charcoal-soft);margin:0 0 3px;font-weight:500}
  .meta dd{margin:0;font-size:12px;color:var(--charcoal);font-weight:500}

  .parties{display:flex;gap:0;margin-top:22px;border:1px solid var(--rule)}
  .party{flex:1;padding:16px 18px;font-size:11.5px;line-height:1.6}
  .party + .party{border-left:1px solid var(--rule)}
  .party h3{font-size:8.5px;text-transform:uppercase;letter-spacing:.18em;
            color:var(--clay);margin:0 0 7px;font-weight:600}
  .party p{margin:0;color:var(--charcoal-soft)}
  .party .name{font-family:'Literata',Georgia,serif;font-weight:600;font-size:13.5px;
               color:var(--charcoal);margin-bottom:4px}
  .party .gstin{margin-top:6px;font-weight:600;color:var(--charcoal)}

  table{width:100%;border-collapse:collapse;margin-top:22px;font-size:11.5px}
  th{background:var(--verdant);color:var(--ivory);text-align:left;padding:10px 9px;
     font-size:8.5px;text-transform:uppercase;letter-spacing:.14em;font-weight:600}
  td{padding:11px 9px;border-bottom:1px solid var(--rule-soft);vertical-align:top}
  tbody tr:nth-child(even){background:var(--ivory)}
  .num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
  .hsn{font-variant-numeric:tabular-nums;color:var(--charcoal-soft);letter-spacing:.02em}
  .strong{font-weight:600}
  .item{font-family:'Literata',Georgia,serif;font-size:13px;color:var(--charcoal)}
  .variant{color:var(--charcoal-soft);font-weight:400}
  .flag{background:var(--clay);color:var(--ivory);font-size:8.5px;padding:2px 6px;
        letter-spacing:.08em;text-transform:uppercase}
  .gift{display:inline-block;margin-left:6px;color:var(--clay);font-size:8.5px;
        letter-spacing:.14em;text-transform:uppercase;font-weight:600;
        vertical-align:1px}
  tfoot td{border-bottom:none;border-top:1.5px solid var(--charcoal);font-weight:600;
           padding-top:11px;background:var(--white)}

  .tablewrap{position:relative}
  .paid{position:absolute;top:46%;left:50%;transform:translate(-50%,-50%) rotate(-15deg);
        font-family:'Literata',Georgia,serif;font-size:82px;font-weight:600;
        letter-spacing:.16em;color:var(--clay);opacity:.13;pointer-events:none;z-index:2;
        border:4px solid var(--clay);border-radius:8px;padding:6px 26px}
  .paid.draft{color:var(--charcoal-soft);border-color:var(--charcoal-soft);font-size:70px}
  .paid.cancelled{font-size:58px;opacity:.2}
  .notes{margin-top:22px;border-top:1px solid var(--rule);padding-top:12px}
  .notes h4{font-size:8.5px;text-transform:uppercase;letter-spacing:.18em;color:var(--charcoal-soft);margin:0 0 6px;font-weight:600}
  .notes p{margin:0 0 3px;font-size:11px;line-height:1.55}
  .notes strong{font-weight:600;color:var(--charcoal)}
  .bank{margin-top:22px;border-top:1px solid var(--rule);padding-top:12px}
  .bank h4{font-size:8.5px;text-transform:uppercase;letter-spacing:.18em;color:var(--charcoal-soft);margin:0 0 6px;font-weight:600}
  .bank dl{display:grid;grid-template-columns:max-content 1fr;gap:3px 22px;margin:0;font-size:11px;line-height:1.5}
  .bank dt{color:var(--charcoal-soft)}
  .bank dd{margin:0;color:var(--charcoal);font-weight:500}
  .terms{margin-top:22px;border-top:1px solid var(--rule);padding-top:12px}
  .terms h4{font-size:8.5px;text-transform:uppercase;letter-spacing:.18em;color:var(--charcoal-soft);margin:0 0 6px;font-weight:600}
  .terms ol{margin:0;padding-left:16px;font-size:10px;line-height:1.55;color:var(--charcoal-soft)}
  .terms li{margin:0 0 2px;padding-left:2px}
  .terms h5{font-size:9.5px;font-weight:600;color:var(--charcoal);margin:10px 0 4px}
  .terms h4 + h5{margin-top:2px}
  .terms strong{font-weight:600;color:var(--charcoal)}
  .tablewrap table{position:relative;z-index:1;background:transparent}
  .tablewrap tbody tr:nth-child(even){background:rgba(250,248,243,.72)}

  .foot{display:flex;justify-content:space-between;align-items:flex-start;
        gap:36px;margin-top:24px}
  .summary{width:320px;font-size:11.5px;flex-shrink:0}
  .summary div{display:flex;justify-content:space-between;padding:6px 12px;
               border-bottom:1px solid var(--rule-soft)}
  .summary .sub{color:var(--charcoal-soft)}
  .summary .band{background:var(--stardust-soft)}
  .summary .grand{background:var(--verdant);color:var(--ivory);border-bottom:none;
                  padding:13px 12px;margin-top:8px;font-size:15px;font-weight:600}
  .summary .grand span:last-child{font-family:'Literata',Georgia,serif;font-size:17px}

  .words{max-width:400px}
  .words h4{font-size:8.5px;text-transform:uppercase;letter-spacing:.18em;
            color:var(--clay);margin:0 0 6px;font-weight:600}
  .inwords{margin:0;font-family:'Literata',Georgia,serif;font-size:12.5px;
           font-weight:500;line-height:1.55;color:var(--charcoal)}
  .fine{margin:10px 0 0;font-size:10.5px;color:var(--charcoal-soft);line-height:1.6}

  footer{margin-top:30px;border-top:1px solid var(--rule);padding-top:16px;
         display:flex;justify-content:space-between;gap:26px;font-size:10.5px;
         color:var(--charcoal-soft)}
  footer strong{color:var(--charcoal);font-family:'Literata',Georgia,serif;
                font-size:12px;font-weight:600}
  .computer{margin:26px 0 0;text-align:center;font-size:9px;letter-spacing:.16em;
            text-transform:uppercase;color:var(--charcoal-soft)}

  /* Browsers drop background colours when printing to save ink, which would
     strip the masthead, the dark table head and the grand-total band and leave
     the document looking broken rather than merely plain. This asks for them
     to be kept. Chrome and Safari honour it; Firefox needs "Print
     backgrounds" ticked in the print dialog. */
  html,body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .masthead,th,.summary .grand,.summary .band,tbody tr:nth-child(even),
  .paid,.flag,.warn{-webkit-print-color-adjust:exact;print-color-adjust:exact}

  @media print{
    html,body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
    body{padding:0}
    .noprint{display:none}
    thead{display:table-header-group}
    tr{break-inside:avoid}
    .masthead,.parties,.meta{break-inside:avoid}
    .foot,footer,.computer,.terms li{break-inside:avoid}
    .terms h4,.terms h5{break-after:avoid}
    .bank,.notes{break-inside:avoid}
    @page{size:A4;margin:12mm 10mm}

    /* Tighter on paper than on screen, so a usual invoice has its items,
       totals and bank details on page 1 and its terms on page 2. The totals
       can't split, so when they don't fit they leave a gap and push the
       terms on to a third page. */
    body{line-height:1.45}
    .masthead{padding:14px 20px}
    .brand{gap:9px}
    .logo{height:50px}
    .doctype{font-size:20px;padding-top:8px}
    .supplier{font-size:11px;line-height:1.5}
    .supplier .gstin{margin-top:4px}
    .meta div{padding:7px 14px}
    .parties,table{margin-top:12px}
    .party{padding:10px 14px;font-size:11px;line-height:1.5}
    .party h3{margin-bottom:4px}
    th{padding:8px 7px}
    td{padding:7px}
    tfoot td{padding-top:8px}
    .foot{margin-top:12px}
    .summary{font-size:11px}
    .summary div{padding:3.5px 12px}
    .summary .grand{padding:9px 12px;margin-top:4px}
    .bank,.notes,.terms{margin-top:12px;padding-top:9px}
    .bank dl{gap:1px 22px}
    footer{margin-top:16px;padding-top:12px}
    .computer{margin-top:14px}
  }
</style></head><body><div class="sheet">

<div class="warn noprint printhint">
  <strong>Printing:</strong> choose <em>Save as PDF</em> as the destination, and
  make sure “Background graphics” (Chrome) or “Print backgrounds” (Firefox) is
  ticked so the colours are kept.
</div>
${gaps.length ? `<div class="warn noprint"><strong>Not ready to issue.</strong>
  The supplier block is missing: ${esc(gaps.join(", "))}.</div>` : ""}
${b2b && !street.length ? `<div class="warn noprint"><strong>Address incomplete.</strong>
  This buyer has a GSTIN, so the invoice should carry the full address, but it
  isn't set on this server (SUPPLIER_STREET).</div>` : ""}
${inv.needsAttention.length ? `<div class="warn noprint"><strong>Needs attention.</strong>
  ${inv.needsAttention.map(esc).join("; ")}.</div>` : ""}

<div class="masthead">
  <div class="brand">
    <img class="logo" src="${LOGO_DATA_URI}" alt="${esc(SUPPLIER.legalName)}" />
    <p class="doctype">Tax Invoice</p>
  </div>
  <div class="supplier">
    <p class="name">${esc(SUPPLIER.legalName)}</p>
    ${supplierAddressLines(SUPPLIER, street).map((l) => `<p>${esc(l)}</p>`).join("")}
    <p>${esc(SUPPLIER.phone)}</p>
    <p>${esc(SUPPLIER.email)}</p>
    <p class="gstin">GSTIN ${esc(SUPPLIER.gstin)}</p>
  </div>
</div>

<div class="meta">
  <div><dt>Invoice No.</dt><dd>${esc(inv.invoiceNumber)}</dd></div>
  <div><dt>${esc(opts.orderLabel ?? "Order No.")}</dt><dd>${esc(inv.orderName || "—")}</dd></div>
  <div><dt>Invoice Date</dt><dd>${esc(DATE_FMT.format(new Date(inv.createdAt)))}</dd></div>
  <div><dt>Payment</dt><dd>${esc(inv.paymentMode)}</dd></div>
  <div><dt>Place of Supply</dt><dd>${esc(inv.placeOfSupply)}</dd></div>
  <div><dt>Supply Type</dt><dd>${inter ? "Inter-state · IGST" : "Intra-state · CGST + SGST"}</dd></div>
</div>

<div class="parties">
  ${partyBlock("Bill to", inv.billTo)}
  ${partyBlock("Ship to", inv.customer)}
</div>

<div class="tablewrap">
${stampWord ? `<span class="paid${stamp === "paid" ? "" : " " + stamp}" aria-hidden="true">${stampWord}</span>` : ""}
<table>
  <thead><tr>
    <th>Item description</th><th>HSN</th><th class="num">Qty</th>
    <th class="num">Unit price</th><th class="num">Taxable value</th>
    <th class="num">GST</th>${taxHeads}<th class="num">Discount</th><th class="num">Total</th>
  </tr></thead>
  <tbody>${rows}${shippingRow}</tbody>
  <tfoot><tr>
    <td>Total</td><td></td><td class="num">${qty}</td>
    <td class="num">${money(inv.totals.gross + inv.discountTotal)}</td>
    <td class="num">${money(inv.totals.taxable)}</td>
    <td></td>
    ${totalTaxCells}
    <td class="num">${inv.discountTotal > 0 ? "−" + money(inv.discountTotal) : money(0)}</td>
    <td class="num">${money(inv.totals.gross)}</td>
  </tr></tfoot>
</table>
</div>

<div class="foot">
<div class="words">
  <h4>Total in words</h4>
  <p class="inwords">${esc(amountInWords(inv.totals.gross).toUpperCase())}</p>
  <p class="fine">Prices are inclusive of GST. Amounts in Indian Rupees.</p>
  ${bank?.length ? `<div class="bank"><h4>Bank details for payment</h4><dl>${bank
  .map((l) => `<dt>${esc(l.label)}</dt><dd>${esc(l.value)}</dd>`)
  .join("")}</dl></div>` : ""}
</div>

<div class="summary">
  <div><span>Value of items</span><span>${money(inv.totals.gross + inv.giftDiscount + inv.codeDiscount)}</span></div>
  <div class="band"><span>Complimentary${inv.giftDiscount > 0 ? "" : " discount"}</span><span>−${money(inv.giftDiscount)}</span></div>
  ${inv.codeDiscount > 0
    ? `<div class="band"><span>Discount${inv.discountCodes.length ? ` (${esc(inv.discountCodes.join(", "))})` : ""}</span><span>−${money(inv.codeDiscount)}</span></div>`
    : ""}
  <div><span>Total Before Tax</span><span>${money(inv.totals.taxable)}</span></div>
  ${taxByRate
    .map((r) =>
      inter
        ? `<div><span>IGST @ ${r.rate}%</span><span>${money(r.igst)}</span></div>`
        : `<div><span>CGST @ ${r.rate / 2}%</span><span>${money(r.cgst)}</span></div>
       <div><span>SGST @ ${r.rate / 2}%</span><span>${money(r.sgst)}</span></div>`
    )
    .join("")}
  <div class="band"><span>Total Tax</span><span>${money(inv.totals.gst)}</span></div>
  <div><span>Total After Tax</span><span>${money(inv.totals.gross)}</span></div>
  <div class="sub"><span>Shipping Amount</span><span>${money(inv.shipping ? inv.shipping.taxable : 0)}</span></div>
  <div class="sub"><span>Shipping Tax</span><span>${money(inv.shipping ? inv.shipping.gst : 0)}</span></div>
  <div class="sub"><span>Shipping Total</span><span>${money(inv.shipping ? inv.shipping.gross : 0)}</span></div>
  <div class="grand"><span>Grand Total</span><span>${money(inv.totals.gross)}</span></div>
</div>
</div>

${bank && !bank.length ? `<div class="warn noprint"><strong>Bank details missing.</strong>
  This is a B2B invoice, so it should carry the bank details for payment, but
  they aren't set on this server (SUPPLIER_BANK).</div>` : ""}
${noteLines.length ? `<div class="notes"><h4>Notes</h4>${noteLines.map((l) => `<p>${richLine(l)}</p>`).join("")}</div>` : ""}
<div class="terms"><h4>Terms &amp; Conditions</h4>${
  b2b
    ? `<h5>B2B sales</h5><ol>${B2B_TERMS.map((t) => `<li><strong>${esc(t.label)}:</strong> ${esc(t.text)}</li>`).join("")}</ol>
  <h5>General</h5>`
    : ""
}<ol>${invoiceTerms(b2b).map((t) => `<li>${esc(t)}</li>`).join("")}</ol></div>
<footer>
  <div><strong>Thank you for your business.</strong><br />
    Questions? ${esc(SUPPLIER.email)}</div>
</footer>
<p class="computer">This is a computer generated invoice. Does not require a signature.</p>


${opts.autoPrint ? `<script>
  // Opened from the "Print / Save as PDF" action: go straight to the dialog so
  // nobody has to hunt for it in a menu.
  window.addEventListener("load", function () { window.print(); });
</script>` : ""}
</div></body></html>`;
}
