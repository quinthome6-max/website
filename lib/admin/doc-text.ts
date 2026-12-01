/**
 * Text typed or pasted into a document's free fields (an invoice's notes, a
 * quotation's terms), printed into its HTML.
 *
 * Text written in ChatGPT or Claude comes marked up: **Payment terms:** for
 * bold, and numbered lines that sometimes end on an empty "10.". Printed
 * raw, the asterisks show on the invoice, so bold is turned into bold and the
 * rest of the markup left out. Pure, so the editors' previews can use it.
 */

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (s: string): string => s.replace(/[&<>"']/g, (c) => ESCAPES[c]);

/** One line as HTML: escaped, with **bold** as bold and stray ** dropped. */
export function richLine(line: string): string {
  return escapeHtml(line)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*\*/g, "");
}

/** The lines worth printing: trimmed, with blank and bare-number lines ("10.", "-") left out. */
export function typedLines(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !/^(\d+[.)]?|[-•*]+)$/.test(l));
}
