// The one reminder a customer gets after leaving checkout: an email, sent by
// the alert sweep (lib/abandoned/alerts.ts) about an hour after their last
// keystroke or PayU visit, with a link that refills their bag in any browser.
//
// Checkout goes around Shopify's own checkout, so Shopify's abandoned-checkout
// emails never fire; before this (13 Dec 2026) nobody heard from us at all
// unless staff followed up by hand.
//
// One per bag, and at most one per email address a week, claimed in Redis
// with SET NX before sending so overlapping sweeps can't send it twice. The
// checkout form tells the customer this email will come.
import crypto from "node:crypto";
import type { AbandonedCheckout } from "@/lib/abandoned/store";
import { restoreUrl } from "@/lib/abandoned/follow-up";
import { redisPipeline } from "@/lib/redis";
import { sendEmail } from "@/lib/email/resend";
import { ORDER_EMAIL_FROM, ORDER_EMAIL_REPLY_TO } from "@/lib/email/config";
import { isPlausibleEmail } from "@/lib/checkout-contact";
import { giftDisplayTitle } from "@/lib/cart-gift";
import { money } from "@/lib/admin/sales/format";
import { WHATSAPP_NUMBER } from "@/lib/contact";
import { SITE } from "@/lib/seo";

/** Quiet this long before the reminder goes. */
export const REMIND_AFTER_MS = 60 * 60_000;
/** Never for anything older: a reminder days later reads as spam. */
const REMIND_WITHIN_MS = 24 * 60 * 60_000;
const BAG_CLAIM_S = 60 * 24 * 60 * 60;
const EMAIL_CLAIM_S = 7 * 24 * 60 * 60;

const bagClaim = (bag: string) => `qh:ab:reminded:${bag}`;
const emailClaim = (email: string) =>
  `qh:ab:reminded-to:${crypto.createHash("sha256").update(email.toLowerCase()).digest("hex").slice(0, 24)}`;

/** Checkouts due a reminder now: left, unpaid, not yet followed up, with an email. */
export function dueForReminder(rows: AbandonedCheckout[], now: number): AbandonedCheckout[] {
  return rows.filter((r) => {
    const idle = now - Date.parse(r.updatedAt);
    return (
      !r.paidAs &&
      !r.recovered &&
      !r.contacted &&
      isPlausibleEmail(r.email) &&
      Boolean(r.restoreToken) &&
      idle >= REMIND_AFTER_MS &&
      idle <= REMIND_WITHIN_MS
    );
  });
}

/** Sends the reminders due; returns how many went. Failures are logged, never thrown. */
export async function remindCustomers(rows: AbandonedCheckout[], now: number): Promise<number> {
  const due = dueForReminder(rows, now);
  if (!due.length) return 0;
  const stamp = new Date(now).toISOString();
  let sent = 0;
  for (const r of due) {
    const [bag, person] = await redisPipeline([
      ["SET", bagClaim(r.bag), stamp, "NX", "EX", BAG_CLAIM_S],
      ["SET", emailClaim(r.email), stamp, "NX", "EX", EMAIL_CLAIM_S],
    ]);
    if (bag !== "OK" || person !== "OK") {
      // Already reminded (this bag, or this person this week). Give back
      // whichever half this sweep did take: a bag left unclaimed is simply
      // skipped again next time, and an address left unclaimed stays free for
      // a later bag.
      const giveBack = [bag === "OK" ? bagClaim(r.bag) : null, person === "OK" ? emailClaim(r.email) : null].filter(
        (k): k is string => Boolean(k)
      );
      if (giveBack.length) await redisPipeline([["DEL", ...giveBack]]).catch(() => undefined);
      continue;
    }
    try {
      const mail = reminderEmail(r);
      await sendEmail({
        from: ORDER_EMAIL_FROM,
        to: [r.email],
        replyTo: ORDER_EMAIL_REPLY_TO,
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
        idempotencyKey: `reminder-${r.bag}`,
      });
      sent += 1;
    } catch (e) {
      await redisPipeline([["DEL", bagClaim(r.bag), emailClaim(r.email)]]).catch(() => undefined);
      console.error("[reminder] send failed", { error: e instanceof Error ? e.message : String(e) });
    }
  }
  if (sent) console.log("[reminder] checkout reminders emailed", { count: sent });
  return sent;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const SERIF = "Literata, Georgia, 'Times New Roman', serif";
const SANS = "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif";

export function reminderEmail(r: AbandonedCheckout): { subject: string; html: string; text: string } {
  const first = r.customerName.split(" ")[0] ?? "";
  const items = r.items.map((i) => {
    const title = giftDisplayTitle(i.title);
    // The gift line is "<Oil> Free" in Shopify; say so plainly.
    const named = title === i.title ? title : `${title} (free)`;
    return i.quantity > 1 ? `${named} × ${i.quantity}` : named;
  });
  const link = restoreUrl(r) ?? `${SITE}/cart`;
  const wa = `https://wa.me/${WHATSAPP_NUMBER}`;
  const subject = "Your Quint Home bag is saved";
  const lead = `${first ? `Hi ${first}, y` : "Y"}ou were nearly done. We've kept your bag just as you left it, with your details filled in.`;

  const text = [
    lead,
    "",
    ...items.map((i) => `- ${i}`),
    r.total ? `Total: ${money(r.total)}` : "",
    "",
    `Finish your order: ${link}`,
    "",
    `Questions first? Reply to this email or message us on WhatsApp: ${wa}`,
    "",
    "This is the only reminder we'll send about this bag.",
    "Quint Home",
  ]
    .filter((l, i, all) => l !== "" || all[i - 1] !== "")
    .join("\n");

  const html = `<!doctype html><html><body style="margin:0;background:#f7f3ee">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f3ee"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e6ded3">
<tr><td style="padding:32px 32px 8px;font-family:${SANS};font-size:11px;letter-spacing:4px;text-transform:uppercase;color:#7a7268">Quint Home</td></tr>
<tr><td style="padding:8px 32px 0;font-family:${SERIF};font-size:28px;line-height:1.15;color:#3a3532">Your bag is saved.</td></tr>
<tr><td style="padding:16px 32px 0;font-family:${SANS};font-size:15px;line-height:1.6;color:#3a3532">${esc(lead)}</td></tr>
<tr><td style="padding:20px 32px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e6ded3;border-bottom:1px solid #e6ded3">
${items.map((i) => `<tr><td style="padding:10px 0;font-family:${SANS};font-size:15px;color:#3a3532">${esc(i)}</td></tr>`).join("")}
${r.total ? `<tr><td style="padding:10px 0;border-top:1px solid #e6ded3;font-family:${SANS};font-size:15px;color:#3a3532">Total <strong>${esc(money(r.total))}</strong></td></tr>` : ""}
</table></td></tr>
<tr><td style="padding:24px 32px 0"><a href="${esc(link)}" style="display:inline-block;background:#3a3532;color:#f7f3ee;font-family:${SANS};font-size:12px;letter-spacing:3px;text-transform:uppercase;text-decoration:none;padding:16px 28px">Finish your order &rarr;</a></td></tr>
<tr><td style="padding:20px 32px 0;font-family:${SANS};font-size:14px;line-height:1.6;color:#5c554f">Questions first? Reply to this email, or <a href="${esc(wa)}" style="color:#8a4a12">message us on WhatsApp</a>.</td></tr>
<tr><td style="padding:24px 32px 32px;font-family:${SANS};font-size:12px;line-height:1.6;color:#7a7268">This is the only reminder we'll send about this bag.</td></tr>
</table></td></tr></table></body></html>`;

  return { subject, html, text };
}
