// The Sales page's one setting: the gross margin, as a percentage of net
// sales, used for gross margin and net profit after ad spend (the CRM keeps
// the same figure per store). Kept in the shop's Redis; SALES_MARGIN_PCT in
// Vercel is the fallback when Redis has none.

import { redisConfigured, redisPipeline } from "@/lib/redis";

const KEY = "admin:sales:margin-pct";

const valid = (v: unknown): number | null => {
  const n = Number(v);
  return v !== null && v !== "" && Number.isFinite(n) && n > 0 && n < 100 ? n : null;
};

export async function marginPct(): Promise<number | null> {
  if (redisConfigured) {
    try {
      const [v] = await redisPipeline([["GET", KEY]]);
      const n = valid(v);
      if (n != null) return n;
    } catch {
      // Fall through to the Vercel variable.
    }
  }
  return valid(process.env.SALES_MARGIN_PCT);
}

export const marginEditable = redisConfigured;

/** Saves the margin; null clears it. */
export async function saveMarginPct(pct: number | null): Promise<void> {
  await redisPipeline([pct == null ? ["DEL", KEY] : ["SET", KEY, String(pct)]]);
}

export { valid as parseMargin };
