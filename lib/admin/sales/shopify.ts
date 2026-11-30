// Store sales for the back office's Sales page, read live from Shopify's Admin
// REST API with the token the order pages already use (read_orders,
// read_customers, read_products). Nothing is stored: every page view reads
// the orders in its window and adds them up — the same reading as the agency
// CRM's Shopify tab (Truth, Products, Customers, Discounts, Stock, Orders).
//
// Counted: every order in the window that is not cancelled, not a test, and
// not the second order written for one PayU payment (tagged PayU-duplicate).
// "Sales" is what the order now totals (Shopify's current_total_price): after
// discounts and any refund, with shipping and GST included, which is the
// figure Shopify's own "Total sales" is closest to.

import { DUPLICATE_TAG } from "@/lib/shopify/admin";
import { daysBetween } from "./range";

const DOMAIN = process.env.SHOPIFY_STORE_DOMAIN;
const TOKEN = process.env.SHOPIFY_ADMIN_TOKEN;
const VERSION = process.env.SHOPIFY_API_VERSION || "2024-10";

export const shopSalesConfigured = Boolean(DOMAIN && TOKEN);

/** The order in Shopify's admin, for a link from the Orders view. */
export function shopifyOrderUrl(id: number): string | null {
  const handle = DOMAIN?.replace(/\.myshopify\.com$/, "");
  return handle ? `https://admin.shopify.com/store/${handle}/orders/${id}` : null;
}

interface RawOrder {
  id: number;
  name: string;
  created_at: string;
  total_price: string;
  current_total_price?: string | null;
  total_discounts?: string | null;
  total_tax?: string | null;
  current_total_tax?: string | null;
  total_shipping_price_set?: { shop_money?: { amount?: string } } | null;
  financial_status?: string | null;
  fulfillment_status?: string | null;
  cancelled_at?: string | null;
  test?: boolean;
  tags?: string | null;
  source_name?: string | null;
  customer?: { id?: number; first_name?: string | null; last_name?: string | null; created_at?: string | null } | null;
  shipping_address?: { city?: string | null; province?: string | null; first_name?: string | null; last_name?: string | null } | null;
  discount_codes?: { code: string; amount: string }[] | null;
  line_items: {
    product_id?: number | null;
    title: string;
    quantity: number;
    price: string;
    discount_allocations?: { amount: string }[] | null;
  }[];
}

const FIELDS = [
  "id", "name", "created_at", "total_price", "current_total_price", "total_discounts",
  "total_tax", "current_total_tax", "total_shipping_price_set", "financial_status",
  "fulfillment_status", "cancelled_at", "test", "tags", "source_name", "customer",
  "shipping_address", "discount_codes", "line_items",
].join(",");

async function get<T>(pathOrUrl: string): Promise<{ json: T; next: string | null }> {
  const url = pathOrUrl.startsWith("https://")
    ? pathOrUrl
    : `https://${DOMAIN}/admin/api/${VERSION}/${pathOrUrl}`;
  const res = await fetch(url, {
    headers: { "X-Shopify-Access-Token": TOKEN as string },
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`Shopify ${res.status}: ${body.slice(0, 200)}`);
  const link = res.headers.get("link");
  const next = link?.match(/<([^>]+)>;\s*rel="next"/)?.[1] ?? null;
  return { json: JSON.parse(body) as T, next };
}

/** Every order placed between two India-time dates, following Shopify's pages. */
async function ordersBetween(since: string, until: string): Promise<{ orders: RawOrder[]; truncated: boolean }> {
  const qs = new URLSearchParams({
    status: "any",
    limit: "250",
    created_at_min: `${since}T00:00:00+05:30`,
    created_at_max: `${until}T23:59:59+05:30`,
    fields: FIELDS,
  });
  let page = await get<{ orders: RawOrder[] }>(`orders.json?${qs}`);
  const orders = [...page.json.orders];
  for (let i = 1; page.next && i < 20; i++) {
    page = await get<{ orders: RawOrder[] }>(page.next);
    orders.push(...page.json.orders);
  }
  return { orders, truncated: Boolean(page.next) };
}

const n = (v: unknown) => Number(v) || 0;
const IST = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });
const istDay = (iso: string) => IST.format(new Date(iso));
const tagsOf = (o: RawOrder) => (o.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean);
const counted = (o: RawOrder) => !o.cancelled_at && !o.test && !tagsOf(o).includes(DUPLICATE_TAG);
const orderSales = (o: RawOrder) => n(o.current_total_price ?? o.total_price);
const lineSales = (l: RawOrder["line_items"][number]) =>
  n(l.price) * n(l.quantity) - (l.discount_allocations ?? []).reduce((a, d) => a + n(d.amount), 0);
const pctOf = (a: number, b: number) => (b > 0 ? (a / b) * 100 : null);
const avg = (a: number, b: number) => (b > 0 ? a / b : null);

/** Where the order was placed, in words. */
function channel(o: RawOrder): string {
  if (tagsOf(o).includes("PayU")) return "Website checkout (PayU)";
  switch (o.source_name) {
    case "web": return "Shopify checkout";
    case "shopify_draft_order": return "Draft order (by hand)";
    case "pos": return "In person (POS)";
    case "iphone":
    case "android": return "Shopify app";
    default: return o.source_name ? `Other (${o.source_name})` : "Other";
  }
}

function titleCase(s: string): string {
  return s.trim().toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase());
}

export interface Tally { label: string; orders: number; sales: number }
export interface ProductSales {
  productId: number | null;
  title: string;
  units: number;
  sales: number;
  orders: number;
  avgPrice: number | null;
  share: number | null;
}
export interface RecentOrder {
  id: number;
  name: string;
  createdAt: string;
  customer: string;
  repeat: boolean;
  items: number;
  itemsText: string;
  code: string | null;
  payment: string;
  fulfilment: string;
  channel: string;
  total: number;
}

export interface StoreSales {
  orders: number;
  sales: number;
  /** Sales less GST and shipping. */
  netSales: number;
  aov: number | null;
  /** Paid units; free oils (₹0 lines) are counted apart. */
  units: number;
  freeGifts: number;
  gross: number;
  discounts: number;
  shipping: number;
  refunds: number;
  gst: number;
  /** A buyer's first order (their Shopify record began in this window). */
  newOrders: number;
  newSales: number;
  returningOrders: number;
  returningSales: number;
  newRevenuePct: number | null;
  returningRevenuePct: number | null;
  aovNew: number | null;
  aovReturning: number | null;
  refundedOrders: number;
  refundRate: number | null;
  unfulfilled: number;
  customers: number;
  /** Buyers whose Shopify record began in this window. */
  newCustomers: number;
  repeatCustomers: number;
  repeatRate: number | null;
  avgSpend: number | null;
  discountRate: number | null;
  ordersWithCode: number;
  ordersWithoutCode: number;
  aovWithCode: number | null;
  aovWithoutCode: number | null;
  daily: { date: string; orders: number; sales: number }[];
  products: ProductSales[];
  channels: Tally[];
  states: Tally[];
  cities: Tally[];
  codes: (Tally & { discount: number; aov: number | null })[];
  topCustomers: Tally[];
  recent: RecentOrder[];
  truncated: boolean;
}

function tally(map: Map<string, Tally>, label: string, sales: number) {
  const t = map.get(label) ?? { label, orders: 0, sales: 0 };
  t.orders += 1;
  t.sales += sales;
  map.set(label, t);
}
const ranked = (map: Map<string, Tally>, max: number) =>
  [...map.values()].sort((a, b) => b.sales - a.sales || b.orders - a.orders).slice(0, max);

function summarise(all: RawOrder[], since: string, until: string, truncated: boolean): StoreSales {
  // Oldest first, so each buyer's first order in the window is met first.
  const live = all.filter(counted).sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
  const daily = new Map(daysBetween(since, until).map((d) => [d, { date: d, orders: 0, sales: 0 }]));
  const products = new Map<string, ProductSales>();
  const channels = new Map<string, Tally>();
  const states = new Map<string, Tally>();
  const cities = new Map<string, Tally>();
  const codes = new Map<string, Tally & { discount: number; aov: number | null }>();
  const people = new Map<string, Tally & { isNew: boolean }>();
  const recent: RecentOrder[] = [];

  let sales = 0, units = 0, freeGifts = 0, gross = 0, discounts = 0, shipping = 0, refunds = 0, gst = 0;
  let newOrders = 0, newSales = 0, refundedOrders = 0, unfulfilled = 0;
  let withCode = 0, withCodeSales = 0;

  for (const o of live) {
    const s = orderSales(o);
    sales += s;
    discounts += n(o.total_discounts);
    const ship = n(o.total_shipping_price_set?.shop_money?.amount);
    shipping += ship;
    refunds += Math.max(0, n(o.total_price) - s);
    gst += n(o.current_total_tax ?? o.total_tax);
    if (/refund/.test(o.financial_status ?? "")) refundedOrders += 1;
    if (!o.fulfillment_status || o.fulfillment_status === "unfulfilled") unfulfilled += 1;

    const d = daily.get(istDay(o.created_at));
    if (d) { d.orders += 1; d.sales += s; }

    // A first order: the buyer's Shopify record began in this window (Shopify
    // makes one at a first purchase) and this is their first order in it.
    // Guest orders without a record count as first orders.
    const c = o.customer;
    const key = c?.id ? String(c.id) : null;
    const seen = key ? people.get(key) : undefined;
    const recordIsNew = !c?.created_at || istDay(c.created_at) >= since;
    const isNew = !seen && recordIsNew;
    if (isNew) { newOrders += 1; newSales += s; }
    const name =
      [c?.first_name, c?.last_name].filter(Boolean).join(" ").trim() ||
      [o.shipping_address?.first_name, o.shipping_address?.last_name].filter(Boolean).join(" ").trim() ||
      "Guest";
    if (key) {
      const t = seen ?? { label: name, orders: 0, sales: 0, isNew: recordIsNew };
      t.orders += 1; t.sales += s;
      people.set(key, t);
    }

    tally(channels, channel(o), s);
    const a = o.shipping_address;
    tally(states, a?.province?.trim() || "Not given", s);
    tally(cities, a?.city?.trim() ? titleCase(a.city) : "Not given", s);
    const oc = o.discount_codes ?? [];
    if (oc.length) { withCode += 1; withCodeSales += s; }
    for (const dc of oc) {
      const code = dc.code.toUpperCase();
      const t = codes.get(code) ?? { label: code, orders: 0, sales: 0, discount: 0, aov: null };
      t.orders += 1; t.sales += s; t.discount += n(dc.amount);
      codes.set(code, t);
    }

    const inOrder = new Set<string>();
    let paidItems = 0;
    for (const l of o.line_items) {
      gross += n(l.price) * n(l.quantity);
      if (n(l.price) === 0) { freeGifts += n(l.quantity); continue; }
      units += n(l.quantity);
      paidItems += n(l.quantity);
      const pk = l.product_id ? String(l.product_id) : l.title;
      const p = products.get(pk) ?? { productId: l.product_id ?? null, title: l.title, units: 0, sales: 0, orders: 0, avgPrice: null, share: null };
      p.units += n(l.quantity);
      p.sales += lineSales(l);
      if (!inOrder.has(pk)) { p.orders += 1; inOrder.add(pk); }
      products.set(pk, p);
    }

    const paid = o.line_items.filter((l) => n(l.price) > 0);
    const first = paid[0] ?? o.line_items[0];
    recent.push({
      id: o.id,
      name: o.name,
      createdAt: o.created_at,
      customer: name,
      repeat: !isNew,
      items: paidItems,
      itemsText: first
        ? `${first.title}${n(first.quantity) > 1 ? ` ×${n(first.quantity)}` : ""}${paid.length > 1 ? ` + ${paid.length - 1} more` : ""}`
        : "—",
      code: oc[0]?.code.toUpperCase() ?? null,
      payment: (o.financial_status ?? "").replace(/_/g, " "),
      fulfilment: (o.fulfillment_status ?? "unfulfilled").replace(/_/g, " "),
      channel: channel(o),
      total: s,
    });
  }

  const orders = live.length;
  const buyers = [...people.values()];
  const repeatCustomers = buyers.filter((b) => b.orders > 1 || !b.isNew).length;
  const productSales = [...products.values()].reduce((a, p) => a + p.sales, 0);
  const returningOrders = orders - newOrders;
  const returningSales = sales - newSales;
  return {
    orders,
    sales,
    netSales: sales - gst - shipping,
    aov: avg(sales, orders),
    units,
    freeGifts,
    gross,
    discounts,
    shipping,
    refunds,
    gst,
    newOrders,
    newSales,
    returningOrders,
    returningSales,
    newRevenuePct: pctOf(newSales, sales),
    returningRevenuePct: pctOf(returningSales, sales),
    aovNew: avg(newSales, newOrders),
    aovReturning: avg(returningSales, returningOrders),
    refundedOrders,
    refundRate: pctOf(refundedOrders, orders),
    unfulfilled,
    customers: buyers.length,
    newCustomers: buyers.filter((b) => b.isNew).length,
    repeatCustomers,
    repeatRate: pctOf(repeatCustomers, buyers.length),
    avgSpend: avg(buyers.reduce((a, b) => a + b.sales, 0), buyers.length),
    discountRate: pctOf(discounts, gross),
    ordersWithCode: withCode,
    ordersWithoutCode: orders - withCode,
    aovWithCode: avg(withCodeSales, withCode),
    aovWithoutCode: avg(sales - withCodeSales, orders - withCode),
    daily: [...daily.values()],
    products: [...products.values()]
      .map((p) => ({ ...p, avgPrice: avg(p.sales, p.units), share: pctOf(p.sales, productSales) }))
      .sort((a, b) => b.sales - a.sales),
    channels: ranked(channels, 8),
    states: ranked(states, 12),
    cities: ranked(cities, 12),
    codes: [...codes.values()].map((c) => ({ ...c, aov: avg(c.sales, c.orders) })).sort((a, b) => b.sales - a.sales).slice(0, 30),
    topCustomers: ranked(people, 15),
    recent: recent.reverse().slice(0, 60),
    truncated,
  };
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) });

export async function storeSales(since: string, until: string): Promise<Result<StoreSales>> {
  if (!shopSalesConfigured) return { ok: false, error: "SHOPIFY_ADMIN_TOKEN is not set" };
  try {
    const { orders, truncated } = await ordersBetween(since, until);
    return { ok: true, data: summarise(orders, since, until, truncated) };
  } catch (e) {
    return fail(e);
  }
}

export interface StockRow {
  productId: number;
  title: string;
  image: string | null;
  stock: number;
  /** Sellable variants with nothing left. */
  variantsOut: number;
  price: number;
  value: number;
  active: boolean;
}

/**
 * Live stock per product. The ₹0 gift products (the free oils) are left out:
 * they have their own page under Gift stock.
 */
export async function productStock(): Promise<Result<StockRow[]>> {
  if (!shopSalesConfigured) return { ok: false, error: "SHOPIFY_ADMIN_TOKEN is not set" };
  try {
    type P = {
      id: number;
      title: string;
      status: string;
      image?: { src?: string } | null;
      variants: { price: string; inventory_quantity?: number }[];
    };
    let page = await get<{ products: P[] }>("products.json?limit=250&fields=id,title,status,image,variants");
    const all = [...page.json.products];
    for (let i = 1; page.next && i < 10; i++) {
      page = await get<{ products: P[] }>(page.next);
      all.push(...page.json.products);
    }
    return {
      ok: true,
      data: all
        .map((p) => ({ p, paid: p.variants.filter((v) => n(v.price) > 0) }))
        .filter(({ paid }) => paid.length > 0)
        .map(({ p, paid }) => {
          const stock = paid.reduce((a, v) => a + Math.max(0, n(v.inventory_quantity)), 0);
          const price = Math.min(...paid.map((v) => n(v.price)));
          return {
            productId: p.id,
            title: p.title,
            image: p.image?.src ?? null,
            stock,
            variantsOut: paid.filter((v) => n(v.inventory_quantity) <= 0).length,
            price,
            value: paid.reduce((a, v) => a + Math.max(0, n(v.inventory_quantity)) * n(v.price), 0),
            active: p.status === "active",
          };
        }),
    };
  } catch (e) {
    return fail(e);
  }
}
