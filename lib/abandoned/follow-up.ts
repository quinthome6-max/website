// The follow-up a customer who left checkout is sent: the WhatsApp/email text
// and the link that refills their bag in any browser. Shared by
// /admin/abandoned and the alert email (lib/abandoned/alerts.ts), so staff
// send the same words from either.

import { SITE } from "@/lib/seo";
import type { AbandonedCheckout } from "@/lib/abandoned/store";

export function restoreUrl(r: AbandonedCheckout): string | null {
  return r.restoreToken
    ? `${SITE}/api/cart/restore?t=${encodeURIComponent(r.restoreToken)}`
    : null;
}

export function followUpMessage(r: AbandonedCheckout): string {
  const first = r.customerName.split(" ")[0];
  const bag = r.items.map((i) => (i.quantity > 1 ? `${i.title} × ${i.quantity}` : i.title)).join(", ");
  const link = restoreUrl(r);
  return (
    `Hi${first ? ` ${first}` : ""}, this is Quint Home. ` +
    `We noticed you didn't finish your order${bag ? ` (${bag})` : ""}. ` +
    (link
      ? `Your bag is saved here, ready to complete: ${link} `
      : `Your bag is still waiting at ${SITE}/cart. `) +
    `Happy to help with any questions.`
  );
}

/** wa.me link with the follow-up typed in, or null without a phone. */
export function whatsAppUrl(r: AbandonedCheckout): string | null {
  const digits = r.phone.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(followUpMessage(r))}` : null;
}
