// Emails the team when someone leaves checkout, so they can be followed up
// while the bag is still on their mind; sends the customer their one reminder
// (lib/abandoned/reminder.ts, which needs no ALERT_EMAILS). Also the daily
// check on the Meta token.
//
// The sweep is run every 15 minutes by a GitHub Actions schedule
// (.github/workflows/abandoned-alerts.yml) calling /api/cron/abandoned-alerts:
// Vercel's Hobby plan runs its own cron at most once a day.
//
// A checkout is alerted once, 30 minutes after the customer's last keystroke or
// PayU visit, if it has a phone or email and no order. "Alerted" is claimed in
// Redis with SET NX before the email goes, so overlapping sweeps can't send it
// twice; a failed send gives the claim back for the next sweep.
//
// Recipients come from ALERT_EMAILS in Vercel (comma-separated), never from the
// code: the repository is public.

import crypto from "node:crypto";
import { abandonedStoreConfigured, listCheckouts, type AbandonedCheckout } from "@/lib/abandoned/store";
import { restoreUrl, whatsAppUrl, followUpMessage } from "@/lib/abandoned/follow-up";
import { remindCustomers } from "@/lib/abandoned/reminder";
import { redisConfigured, redisPipeline } from "@/lib/redis";
import { sendEmail } from "@/lib/email/resend";
import { ORDER_EMAIL_FROM, RESEND_API_KEY } from "@/lib/email/config";
import { isPlausibleEmail } from "@/lib/checkout-contact";
import { metaAdsConfigured, tokenStatus } from "@/lib/admin/sales/meta";
import { money } from "@/lib/admin/sales/format";
import { istToday } from "@/lib/admin/sales/range";
import { SITE } from "@/lib/seo";

export const ALERT_TO = (process.env.ALERT_EMAILS ?? "")
  .split(/[\s,;]+/)
  .map((s) => s.trim())
  .filter((s) => s && isPlausibleEmail(s));

/** Why nothing can be emailed at all (team alerts or customer reminders). */
function sweepBlocker(): string | null {
  if (!RESEND_API_KEY) return "RESEND_API_KEY is not set";
  if (!redisConfigured || !abandonedStoreConfigured) return "Redis is not connected";
  return null;
}

/** Why team alerts can't go out, or null when they can. Names only, no values. */
export function alertsBlocker(): string | null {
  if (!ALERT_TO.length) return "ALERT_EMAILS is not set";
  return sweepBlocker();
}

/** Quiet this long before it counts as left. */
const QUIET_MS = 30 * 60_000;
/** Never alert about anything older: keeps the first run, or a run after an
 *  outage, from mailing a backlog nobody can act on any more. */
const WINDOW_MS = 24 * 60 * 60_000;
const CLAIM_TTL_S = 30 * 24 * 60 * 60;
const claimKey = (bag: string) => `qh:ab:alerted:${bag}`;

export interface SweepReport {
  ran: boolean;
  reason?: string;
  alerted: number;
  /** Customers sent their one checkout reminder (lib/abandoned/reminder.ts). */
  reminded: number;
  metaToken: "ok" | "alerted" | "checked-today" | "not-connected" | "skipped" | "error";
}

export async function runAlertSweep(now = Date.now()): Promise<SweepReport> {
  const blocker = sweepBlocker();
  if (blocker) return { ran: false, reason: blocker, alerted: 0, reminded: 0, metaToken: "skipped" };

  // At most one sweep every 4 minutes, however often the URL is called.
  const [lock] = await redisPipeline([["SET", "qh:alerts:sweep-lock", String(now), "NX", "EX", 240]]);
  if (lock !== "OK") return { ran: false, reason: "ran in the last 4 minutes", alerted: 0, reminded: 0, metaToken: "skipped" };

  // listCheckouts also asks Shopify which PayU transactions became orders, so
  // nobody who paid is alerted about or reminded.
  let rows: AbandonedCheckout[] = [];
  try {
    rows = await listCheckouts(100);
  } catch (e) {
    console.error("[alerts] could not list checkouts", { error: e instanceof Error ? e.message : String(e) });
  }

  // Team alerts need ALERT_EMAILS; the customer's own reminder does not.
  let alerted = 0;
  if (ALERT_TO.length) {
    try {
      alerted = await alertAbandoned(rows, now);
    } catch (e) {
      console.error("[alerts] abandoned-checkout alert failed", { error: e instanceof Error ? e.message : String(e) });
    }
  }
  let reminded = 0;
  try {
    reminded = await remindCustomers(rows, now);
  } catch (e) {
    console.error("[alerts] customer reminders failed", { error: e instanceof Error ? e.message : String(e) });
  }
  const metaToken = ALERT_TO.length ? await checkMetaToken(now) : "skipped";
  return { ran: true, alerted, reminded, metaToken };
}

/* -------------------------------------------------------------------------- */
/* Abandoned checkouts                                                        */
/* -------------------------------------------------------------------------- */

async function alertAbandoned(rows: AbandonedCheckout[], now: number): Promise<number> {
  const due = rows.filter((r) => {
    const idle = now - Date.parse(r.updatedAt);
    return !r.paidAs && !r.recovered && !r.contacted && Boolean(r.email || r.phone) && idle >= QUIET_MS && idle <= WINDOW_MS;
  });
  if (!due.length) return 0;

  const stamp = new Date(now).toISOString();
  const claims = await redisPipeline(due.map((r) => ["SET", claimKey(r.bag), stamp, "NX", "EX", CLAIM_TTL_S]));
  const fresh = due.filter((_, i) => claims[i] === "OK");
  if (!fresh.length) return 0;

  try {
    const mail = abandonedEmail(fresh, now);
    await sendEmail({
      from: ORDER_EMAIL_FROM,
      to: ALERT_TO,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      idempotencyKey: `abandoned-${crypto.createHash("sha256").update(fresh.map((r) => r.bag).join(",")).digest("hex").slice(0, 32)}`,
    });
  } catch (e) {
    await redisPipeline([["DEL", ...fresh.map((r) => claimKey(r.bag))]]).catch(() => undefined);
    throw e;
  }
  console.log("[alerts] abandoned checkouts emailed", { count: fresh.length });
  return fresh.length;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const TIME = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

const STAGE = {
  form: "Left at the form (never pressed Pay)",
  payment: "Left at payment (reached PayU, didn't pay)",
} as const;

function who(r: AbandonedCheckout): string {
  return r.customerName || r.phone || r.email || "Someone";
}

function abandonedEmail(rows: AbandonedCheckout[], now: number) {
  const total = rows.reduce((s, r) => s + r.total, 0);
  const subject =
    rows.length === 1
      ? `Left checkout: ${who(rows[0])} · ${money(rows[0].total)}`
      : `${rows.length} people left checkout · ${money(total)}`;

  const blocks = rows.map((r) => {
    const mins = Math.round((now - Date.parse(r.updatedAt)) / 60_000);
    const bag = r.items.map((i) => (i.quantity > 1 ? `${i.title} × ${i.quantity}` : i.title)).join(", ");
    const wa = whatsAppUrl(r);
    const restore = restoreUrl(r);
    const mailto = r.email
      ? `mailto:${r.email}?subject=${encodeURIComponent("Your Quint Home bag")}&body=${encodeURIComponent(followUpMessage(r))}`
      : null;
    const line = (label: string, value: string) =>
      `<tr><td style="padding:3px 12px 3px 0;color:#7a7268;white-space:nowrap;vertical-align:top">${label}</td><td style="padding:3px 0">${value}</td></tr>`;
    const link = (href: string, text: string) =>
      `<a href="${esc(href)}" style="color:#8a4a12;font-weight:600">${esc(text)}</a>`;
    const html =
      `<div style="border-top:1px solid #e6ded3;padding:16px 0">` +
      `<p style="margin:0 0 6px;font-size:16px;font-weight:600">${esc(who(r))} · ${esc(money(r.total))}</p>` +
      `<p style="margin:0 0 10px;color:#8a4a12">${esc(STAGE[r.stage])}, ${mins} min ago (${esc(TIME.format(new Date(r.updatedAt)))})</p>` +
      `<table style="border-collapse:collapse;font-size:14px">` +
      (bag ? line("Bag", esc(bag)) : "") +
      (r.discountCode ? line("Code", esc(r.discountCode)) : "") +
      (r.phone ? line("Phone", esc(r.phone) + (wa ? ` · ${link(wa, "WhatsApp them")}` : "")) : "") +
      (r.email ? line("Email", esc(r.email) + (mailto ? ` · ${link(mailto, "Email them")}` : "")) : "") +
      (r.address ? line("Address", esc(r.address)) : "") +
      (restore ? line("Their bag", link(restore, "Link that refills it")) : "") +
      `</table></div>`;
    const text = [
      `${who(r)} · ${money(r.total)}`,
      `${STAGE[r.stage]}, ${mins} min ago`,
      bag && `Bag: ${bag}`,
      r.discountCode && `Code: ${r.discountCode}`,
      r.phone && `Phone: ${r.phone}${wa ? ` (WhatsApp: ${wa})` : ""}`,
      r.email && `Email: ${r.email}`,
      r.address && `Address: ${r.address}`,
      restore && `Their bag: ${restore}`,
    ]
      .filter(Boolean)
      .join("\n");
    return { html, text };
  });

  const html =
    `<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#2b2723;max-width:600px">` +
    `<p style="margin:0 0 4px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#7a7268">Quint Home · abandoned checkout</p>` +
    blocks.map((b) => b.html).join("") +
    `<p style="border-top:1px solid #e6ded3;padding-top:14px;font-size:13px;color:#7a7268">` +
    `The WhatsApp and email buttons open a ready-written message with the link to their bag. ` +
    `After you reach out, mark them as contacted at <a href="${SITE}/admin/abandoned" style="color:#8a4a12">${SITE.replace("https://", "")}/admin/abandoned</a>, which then shows whether they bought.</p>` +
    `</div>`;
  const text =
    blocks.map((b) => b.text).join("\n\n") + `\n\nMark them as contacted at ${SITE}/admin/abandoned once you reach out.`;
  return { subject, html, text };
}

/* -------------------------------------------------------------------------- */
/* Meta token                                                                 */
/* -------------------------------------------------------------------------- */

/** Once a day: is the Meta token still accepted, and not about to expire? */
async function checkMetaToken(now: number): Promise<SweepReport["metaToken"]> {
  if (!metaAdsConfigured) return "not-connected";
  const key = `qh:alerts:meta-token:${istToday()}`;
  const [claim] = await redisPipeline([["SET", key, String(now), "NX", "EX", 2 * 86400]]);
  if (claim !== "OK") return "checked-today";

  const res = await tokenStatus();
  if (!res.ok) {
    // Meta or the network failed, not the token: try again on the next sweep.
    await redisPipeline([["DEL", key]]).catch(() => undefined);
    console.warn("[alerts] Meta token check could not reach Meta", { error: res.error });
    return "error";
  }
  const t = res.data;
  const daysLeft = t.daysLeft;
  if (t.valid && (daysLeft == null || daysLeft > 7)) return "ok";

  const subject = t.valid
    ? `Meta token expires in ${daysLeft} day${daysLeft === 1 ? "" : "s"}: make a new one`
    : "Meta token stopped working: the Sales page has no ad data";
  const steps =
    "Business settings → Users → System users → admin → Generate new token. " +
    "Pick the app QUINTHOME DASHBOARD APP, expiry Never, permission ads_read. " +
    "Paste the token into META_ADS_TOKEN in Vercel (Settings → Environment Variables) and redeploy. Paste it nowhere else.";
  const why = t.valid ? `It expires on ${t.expiresAt?.slice(0, 10)}.` : `Meta says: ${t.error ?? "not valid"}.`;
  try {
    await sendEmail({
      from: ORDER_EMAIL_FROM,
      to: ALERT_TO,
      subject,
      text: `${why}\n\nTo fix it: ${steps}\n\nYou'll get this once a day until it's fixed.`,
      html:
        `<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#2b2723;max-width:600px">` +
        `<p>${esc(why)}</p><p><strong>To fix it:</strong> ${esc(steps)}</p>` +
        `<p style="color:#7a7268;font-size:13px">You'll get this once a day until it's fixed. Status: ${SITE}/admin/sales?view=ads</p></div>`,
      idempotencyKey: `meta-token-${istToday()}`,
    });
    return "alerted";
  } catch (e) {
    await redisPipeline([["DEL", key]]).catch(() => undefined);
    console.error("[alerts] Meta token alert failed", { error: e instanceof Error ? e.message : String(e) });
    return "error";
  }
}
