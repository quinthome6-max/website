import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fileDueInvoices } from "@/lib/admin/invoice-archive/filing";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * The daily filing run (vercel.json), so a website order is filed even if
 * nobody opens the invoice folders before it falls out of Shopify's 60-day
 * window.
 *
 * Vercel Cron sends "Authorization: Bearer <CRON_SECRET>" when that variable is
 * set. Without it this route stays shut: it starts a browser, so it isn't
 * left for anyone to call.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  if (!secret || given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
    return NextResponse.json({ error: "Not authorised" }, { status: 401 });
  }
  const report = await fileDueInvoices({ budgetMs: 45_000 });
  if (report.errors.length || report.held.length) {
    console.error("[invoice-archive] daily filing", {
      filed: report.filed,
      remaining: report.remaining,
      held: report.held.map((h) => h.label),
      errors: report.errors,
    });
  } else {
    console.log("[invoice-archive] daily filing", { filed: report.filed, updated: report.updated, remaining: report.remaining });
  }
  return NextResponse.json(report);
}
