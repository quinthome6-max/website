import { NextResponse } from "next/server";
import { runAlertSweep } from "@/lib/abandoned/alerts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * The abandoned-checkout alert sweep and the daily Meta token check
 * (lib/abandoned/alerts.ts), called every 15 minutes by
 * .github/workflows/abandoned-alerts.yml.
 *
 * Open on purpose, so the schedule needs no secret: calling it can only send
 * the team an alert, or a customer the one reminder, that was due anyway; each
 * checkout is alerted and reminded once, and a
 * Redis lock holds it to one real sweep every 4 minutes. It answers with
 * nothing more than whether it ran, because the GitHub log is public.
 */
export async function GET() {
  try {
    const report = await runAlertSweep();
    if (report.ran) console.log("[alerts] sweep", report);
    else if (report.reason !== "ran in the last 4 minutes") console.warn("[alerts] sweep skipped", { reason: report.reason });
    return NextResponse.json({ ok: true, ran: report.ran }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[alerts] sweep failed", { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json({ ok: false }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
