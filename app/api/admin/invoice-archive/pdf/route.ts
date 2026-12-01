import { NextResponse } from "next/server";
import { currentStaffShop } from "@/lib/admin/session";
import { getEntry, readPdf } from "@/lib/admin/invoice-archive/store";

export const dynamic = "force-dynamic";

/**
 * One filed invoice PDF, from the private store. The store's files have no
 * public address, so this is the only way to one, behind the staff sign-in.
 * ?inline=1 opens it in the browser instead of saving it.
 */
export async function GET(request: Request) {
  if (!(await currentStaffShop())) {
    return new NextResponse("Not authorised", { status: 401 });
  }
  const url = new URL(request.url);
  const entry = await getEntry(url.searchParams.get("id") ?? "");
  if (!entry) return new NextResponse("Invoice not filed", { status: 404 });

  const body = await readPdf(entry.month, entry.id);
  if (!body) return new NextResponse("The PDF is missing from the folder", { status: 404 });

  const name = `${entry.filename}.pdf`;
  // A name in Devanagari leaves nothing but its dashes behind: tidy them.
  const ascii =
    name
      .replace(/[^\x20-\x7E]/g, "")
      .replace(/"/g, "")
      .replace(/-{2,}/g, "-")
      .replace(/-+\.pdf$/, ".pdf") || "Tax-Invoice.pdf";
  const disposition = url.searchParams.get("inline") === "1" ? "inline" : "attachment";
  return new Response(body as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      // ASCII name for older clients, the full one (Hindi, Marathi…) for the rest.
      "Content-Disposition": `${disposition}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
