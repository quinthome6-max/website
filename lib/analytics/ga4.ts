/**
 * Google Analytics 4 — the thin wrapper the Meta Pixel helpers call.
 *
 * Every shop event already passes through lib/analytics/pixel.ts; each one
 * there also calls into this file, so GA4 and Meta always count the same
 * moments. Nothing here loads gtag.js — components/analytics/google-analytics.tsx
 * does that once in the layout — and with no measurement id set, every call
 * is a no-op.
 *
 * Page views are GA4's own: "enhanced measurement" counts client-side route
 * changes from the browser history, so they are not sent by hand.
 */

/** quinthome.in's GA4 web stream. Public by nature (it is in every page), so
 *  kept here like the Clarity and Meta Pixel ids; NEXT_PUBLIC_GA_ID overrides. */
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || "G-T5Y716X7TM";

type Gtag = (...args: unknown[]) => void;

/**
 * Commands asked for before the ga4-init script has defined window.gtag.
 *
 * A product page's view_item fires as the page hydrates, which is before that
 * script runs. It used to be pushed onto dataLayer as a plain array, which
 * gtag.js does not read as a command (it expects the `arguments` object its
 * own stub pushes), and it would have come ahead of gtag('config') anyway. So
 * GA4 never saw a product view (found 13 Dec 2026), while add_to_cart, which
 * comes later, did. Held here instead, and sent through the real stub, after
 * 'js' and 'config', as soon as it exists.
 */
const held: unknown[][] = [];
let waiting: ReturnType<typeof setInterval> | null = null;

function gtag(...args: unknown[]): void {
  if (!GA_ID || typeof window === "undefined") return;
  const w = window as unknown as { gtag?: Gtag };
  if (w.gtag) {
    w.gtag(...args);
    return;
  }
  held.push(args);
  if (waiting) return;
  let tries = 0;
  waiting = setInterval(() => {
    tries += 1;
    if (w.gtag) for (const a of held.splice(0)) w.gtag(...a);
    // Analytics blocked or never loading: stop asking after a minute.
    if (w.gtag || tries >= 300) {
      clearInterval(waiting!);
      waiting = null;
    }
  }, 200);
}

export interface GaItem {
  item_id: string;
  item_name?: string;
  item_category?: string;
  price?: number;
  quantity?: number;
}

export function gaEvent(name: string, params: Record<string, unknown>): void {
  gtag("event", name, { currency: "INR", ...params });
}
