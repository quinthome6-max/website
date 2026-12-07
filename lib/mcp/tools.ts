// What Claude can ask the store, through the connector at /api/mcp. Every tool
// reads; none writes. They reuse the readers behind /admin/sales and
// /admin/abandoned, so Claude sees the same figures the admin pages show.

import { listCheckouts, abandonedStoreConfigured } from "@/lib/abandoned/store";
import { restoreUrl, whatsAppUrl } from "@/lib/abandoned/follow-up";
import { adSpend, adsOverview, creatives, metaAdsConfigured, tokenStatus } from "@/lib/admin/sales/meta";
import { productStock, storeSales } from "@/lib/admin/sales/shopify";
import { SHOPIFY_DAYS, istToday, shiftDay } from "@/lib/admin/sales/range";

type Args = Record<string, unknown>;

export interface ToolResult {
  content: { type: "text"; text: string }[];
  isError?: boolean;
}

interface Tool {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  run(args: Args): Promise<unknown>;
}

class ToolError extends Error {}

/* -------------------------------------------------------------------------- */
/* Dates                                                                      */
/* -------------------------------------------------------------------------- */

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const RANGE_SCHEMA = {
  from: { type: "string", description: "First day, YYYY-MM-DD, India time. Default: 6 days before `to`." },
  to: { type: "string", description: "Last day, YYYY-MM-DD, India time, inclusive. Default: today." },
};

function dates(args: Args, opts: { shopify?: boolean; maxDays?: number } = {}) {
  const today = istToday();
  let to = typeof args.to === "string" && DATE.test(args.to) ? args.to : today;
  if (to > today) to = today;
  let from = typeof args.from === "string" && DATE.test(args.from) ? args.from : shiftDay(to, -6);
  if (from > to) from = to;
  const notes: string[] = [];
  if (opts.shopify) {
    const floor = shiftDay(today, -SHOPIFY_DAYS);
    if (to < floor) throw new ToolError(`Shopify only gives this store its last ${SHOPIFY_DAYS} days of orders (from ${floor}).`);
    if (from < floor) {
      from = floor;
      notes.push(`Shopify only gives this store its last ${SHOPIFY_DAYS} days of orders, so the figures start ${floor}.`);
    }
  }
  const max = opts.maxDays ?? 400;
  if (Date.parse(to) - Date.parse(from) > (max - 1) * 86400000) {
    from = shiftDay(to, -(max - 1));
    notes.push(`Limited to ${max} days, so the figures start ${from}.`);
  }
  return { from, to, notes };
}

function unwrap<T>(r: { ok: true; data: T } | { ok: false; error: string }, who: string): T {
  if (!r.ok) throw new ToolError(`${who}: ${r.error}`);
  return r.data;
}

const round = (n: number | null, places = 2) => (n == null || !Number.isFinite(n) ? null : Number(n.toFixed(places)));
const int = (v: unknown, dflt: number, min: number, max: number) => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : dflt;
};

/* -------------------------------------------------------------------------- */
/* Tools                                                                      */
/* -------------------------------------------------------------------------- */

export const TOOLS: Tool[] = [
  {
    name: "store_sales",
    title: "Store sales (Shopify)",
    description:
      "Quint Home's real sales from Shopify for a date range: revenue, orders, AOV, units, discounts, refunds, GST, shipping, " +
      "new vs returning customers, sales by product, channel, state, city and discount code, top customers, a daily series, " +
      "and Meta ad spend for the same days with blended ROAS and cost per order. Amounts in INR. Only the last 60 days exist.",
    inputSchema: { type: "object", properties: RANGE_SCHEMA, additionalProperties: false },
    async run(args) {
      const { from, to, notes } = dates(args, { shopify: true });
      const [sales, spend] = await Promise.all([storeSales(from, to), metaAdsConfigured ? adSpend(from, to) : null]);
      const s = unwrap(sales, "Shopify");
      const { recent: _recent, ...rest } = s;
      void _recent;
      const ads = spend && spend.ok ? spend.data : null;
      return {
        from,
        to,
        notes,
        currency: "INR",
        ...rest,
        cities: rest.cities.slice(0, 20),
        states: rest.states.slice(0, 20),
        topCustomers: rest.topCustomers.slice(0, 20),
        metaAds: ads
          ? {
              spend: round(ads.spend),
              metaReportedRevenue: round(ads.revenue),
              metaReportedPurchases: ads.purchases,
              blendedRoas: ads.spend > 0 ? round(s.sales / ads.spend) : null,
              costPerOrder: s.orders > 0 ? round(ads.spend / s.orders) : null,
              costPerNewCustomer: s.newCustomers > 0 ? round(ads.spend / s.newCustomers) : null,
              note: "Blended: all store sales against all Meta spend. Most orders are organic, so this is not Meta's own ROAS.",
            }
          : spend && !spend.ok
            ? { error: spend.error }
            : { error: "Meta Ads is not connected" },
      };
    },
  },
  {
    name: "recent_orders",
    title: "Orders (Shopify)",
    description:
      "Orders placed in a date range, newest first (up to 60): order number, date, customer, repeat buyer or not, items, " +
      "discount code, payment and fulfilment status, channel and total in INR. Only the last 60 days exist.",
    inputSchema: {
      type: "object",
      properties: { ...RANGE_SCHEMA, limit: { type: "integer", minimum: 1, maximum: 60, description: "How many, default 25." } },
      additionalProperties: false,
    },
    async run(args) {
      const { from, to, notes } = dates(args, { shopify: true });
      const s = unwrap(await storeSales(from, to), "Shopify");
      return { from, to, notes, totalOrdersInRange: s.orders, orders: s.recent.slice(0, int(args.limit, 25, 1, 60)) };
    },
  },
  {
    name: "stock",
    title: "Stock (Shopify)",
    description: "Live stock for every product: units on hand, variants sold out, price, stock value in INR and whether it's active.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    async run() {
      const rows = unwrap(await productStock(), "Shopify");
      return { products: rows.map(({ image: _i, ...r }) => (void _i, r)) };
    },
  },
  {
    name: "meta_ads",
    title: "Meta ads performance",
    description:
      "Meta (Facebook/Instagram) ads for a date range, with the period before it for comparison: spend, impressions, clicks, CTR, CPM, " +
      "landing page views, add to cart, checkouts, purchases, Meta-reported revenue, ROAS, CAC, a daily series and every campaign that spent.",
    inputSchema: { type: "object", properties: RANGE_SCHEMA, additionalProperties: false },
    async run(args) {
      const { from, to, notes } = dates(args, { maxDays: 400 });
      return { from, to, notes, ...unwrap(await adsOverview(from, to), "Meta") };
    },
  },
  {
    name: "meta_creatives",
    title: "Meta ad creatives",
    description:
      "Every ad that spent in a date range, most spend first: ad, campaign and ad set names, status, image link, video or not, " +
      "spend, clicks, CTR, purchases, ROAS, and for videos the hook rate (3-second views) and hold rate (ThruPlays).",
    inputSchema: {
      type: "object",
      properties: { ...RANGE_SCHEMA, limit: { type: "integer", minimum: 1, maximum: 100, description: "How many, default 30." } },
      additionalProperties: false,
    },
    async run(args) {
      const { from, to, notes } = dates(args, { maxDays: 400 });
      const rows = unwrap(await creatives(from, to), "Meta");
      const limit = int(args.limit, 30, 1, 100);
      return { from, to, notes, total: rows.length, ads: [...rows].sort((a, b) => b.spend - a.spend).slice(0, limit) };
    },
  },
  {
    name: "abandoned_checkouts",
    title: "Abandoned checkouts",
    description:
      "People who started checkout and didn't pay, newest first: name, phone, email, address, bag contents, total in INR, " +
      "whether they left at the form or at payment, whether staff contacted them, plus a WhatsApp link with the follow-up typed in " +
      "and the link that refills their bag. Checkouts that turned into orders are left out unless include_paid is true.",
    inputSchema: {
      type: "object",
      properties: {
        days: { type: "integer", minimum: 1, maximum: 60, description: "How far back, default 7." },
        include_paid: { type: "boolean", description: "Also list those that later paid. Default false." },
      },
      additionalProperties: false,
    },
    async run(args) {
      if (!abandonedStoreConfigured) throw new ToolError("The abandoned-checkout store (Redis) is not connected");
      const since = Date.now() - int(args.days, 7, 1, 60) * 86400000;
      const rows = (await listCheckouts(200)).filter((r) => Date.parse(r.updatedAt) >= since);
      const keep = args.include_paid === true ? rows : rows.filter((r) => !r.paidAs && !r.recovered);
      return {
        count: keep.length,
        valueInr: keep.reduce((s, r) => s + r.total, 0),
        checkouts: keep.map((r) => ({
          lastActivity: r.updatedAt,
          status: r.paidAs ? `paid as ${r.paidAs}` : r.recovered ? `recovered as ${r.order}` : r.contacted ? "contacted" : r.stage === "payment" ? "left at payment" : "left at form",
          name: r.customerName,
          phone: r.phone,
          email: r.email,
          address: r.address,
          items: r.items,
          totalInr: r.total,
          discountCode: r.discountCode || null,
          whatsApp: whatsAppUrl(r),
          restoreLink: restoreUrl(r),
        })),
      };
    },
  },
  {
    name: "meta_token_status",
    title: "Meta token status",
    description: "Whether the Meta access token the site uses still works, when it expires (null means never) and its permissions.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    async run() {
      return unwrap(await tokenStatus(), "Meta");
    },
  },
];

export const toolList = () =>
  TOOLS.map(({ name, title, description, inputSchema }) => ({
    name,
    title,
    description,
    inputSchema,
    annotations: { title, readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  }));

export async function callTool(name: unknown, args: unknown): Promise<ToolResult | null> {
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) return null;
  try {
    const out = await tool.run(args && typeof args === "object" ? (args as Args) : {});
    return { content: [{ type: "text", text: JSON.stringify(out) }] };
  } catch (e) {
    if (!(e instanceof ToolError)) console.error("[mcp] tool failed", { tool: tool.name, error: e instanceof Error ? e.message : String(e) });
    return { content: [{ type: "text", text: e instanceof Error ? e.message : String(e) }], isError: true };
  }
}
