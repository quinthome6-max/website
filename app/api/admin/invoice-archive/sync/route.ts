import { NextResponse } from "next/server";
import { currentStaffShop } from "@/lib/admin/session";
import { fileDueInvoices } from "@/lib/admin/invoice-archive/filing";

export const dynamic = "force-dynamic";
// Headless Chromium needs the Node runtime and time to start.
export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Files whatever is due, for about 40 seconds, and says what is left. The
 * folders page calls it on opening and again while invoices remain.
 */
export async function POST() {
  if (!(await currentStaffShop())) {
    return NextResponse.json({ error: "Not authorised" }, { status: 401 });
  }
  const report = await fileDueInvoices({ budgetMs: 40_000 });
  return NextResponse.json(report, { headers: { "Cache-Control": "no-store" } });
}
