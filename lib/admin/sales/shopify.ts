// Store sales for the back office's Sales page, read live from Shopify's Admin
// REST API with the token the order pages already use (read_orders,
// read_customers, read_products). Nothing is stored: every page view reads
// the orders in its window and adds them up.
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
  shipping_address?: { city?: string | null; province?: string | null } | null;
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

export interface Tally { label: string; orders: number; sales: number }
export interface ProductSales { productId: number | null; title: string; units: number; sales: number; orders: number }

export interface StoreSales {
  orders: number;
  sales: number;
  aov: number | null;
  /** Paid units; free oils (₹0 lines) are counted apart. */
  units: number;
  freeGifts: number;
  gross: number;
  discounts: number;
  shipping: number;
  refunds: number;
  gst: number;
  /** First order from this customer in the window (or no customer record). */
  newOrders: number;
  newSales: number;
  returningOrders: number;
  returningSales: number;
  refundedOrders: number;
  unfulfilled: number;
  customers: number;
  repeatCustomers: number;
  daily: { date: string; orders: number; sales: number }[];
  products: ProductSales[];
  channels: Tally[];
  states: Tally[];
  cities: Tally[];
  codes: (Tally & { discount: number })[];
  topCustomers: Tally[];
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
  const live = all.filter(counted);
  const daily = new Map(daysBetween(since, until).map((d) => [d, { date: d, orders: 0, sales: 0 }]));
  const products = new Map<string, ProductSales>();
  const channels = new Map<string, Tally>();
  const states = new Map<string, Tally>();
  const cities = new Map<string, Tally>();
  const codes = new Map<string, Tally & { discount: number }>();
  const people = new Map<string, Tally>();

  let sales = 0, units = 0, freeGifts = 0, gross = 0, discounts = 0, shipping = 0, refunds = 0, gst = 0;
  let newOrders = 0, newSales = 0, refundedOrders = 0, unfulfilled = 0;

  for (const o of live) {
    const s = orderSales(o);
    sales += s;
    discounts += n(o.total_discounts);
    shipping += n(o.total_shipping_price_set?.shop_money?.amount);
    refunds += Math.max(0, n(o.total_price) - s);
    gst += n(o.current_total_tax ?? o.total_tax);
    if (/refund/.test(o.financial_status ?? "")) refundedOrders += 1;
    if (!o.fulfillment_status || o.fulfillment_status === "unfulfilled") unfulfilled += 1;

    const d = daily.get(istDay(o.created_at));
    if (d) { d.orders += 1; d.sales += s; }

    // New = the customer record was created in this window (Shopify makes
    // one at a buyer's first order), or there is no record at all.
    const c = o.customer;
    const isNew = !c?.created_at || istDay(c.created_at) >= since;
    if (isNew) { newOrders += 1; newSales += s; }
    if (c?.id) {
      const name = [c.first_name, c.last_name].filter(Boolean).join(" ").trim() || `Customer ${c.id}`;
      const key = String(c.id);
      const t = people.get(key) ?? { label: name, orders: 0, sales: 0 };
      t.orders += 1; t.sales += s;
      people.set(key, t);
    }

    tally(channels, channel(o), s);
    const a = o.shipping_address;
    tally(states, a?.province?.trim() || "Not given", s);
    tally(cities, a?.city?.trim() ? titleCase(a.city) : "Not given", s);
    for (const dc of o.discount_codes ?? []) {
      const code = dc.code.toUpperCase();
      const t = codes.get(code) ?? { label: code, orders: 0, sales: 0, discount: 0 };
      t.orders += 1; t.sales += s; t.discount += n(dc.amount);
      codes.set(code, t);
    }

    const seen = new Set<string>();
    for (const l of o.line_items) {
      gross += n(l.price) * n(l.quantity);
      if (n(l.price) === 0) { freeGifts += n(l.quantity); continue; }
      units += n(l.quantity);
      const key = l.product_id ? String(l.product_id) : l.title;
      const p = products.get(key) ?? { productId: l.product_id ?? null, title: l.title, units: 0, sales: 0, orders: 0 };
      p.units += n(l.quantity);
      p.sales += lineSales(l);
      if (!seen.has(key)) { p.orders += 1; seen.add(key); }
      products.set(key, p);
    }
  }

  const orders = live.length;
  const buyers = [...people.values()];
  return {
    orders,
    sales,
    aov: orders ? sales / orders : null,
    units,
    freeGifts,
    gross,
    discounts,
    shipping,
    refunds,
    gst,
    newOrders,
    newSales,
    returningOrders: orders - newOrders,
    returningSales: sales - newSales,
    refundedOrders,
    unfulfilled,
    customers: buyers.length,
    repeatCustomers: buyers.filter((b) => b.orders > 1).length,
    daily: [...daily.values()],
    products: [...products.values()].sort((a, b) => b.sales - a.sales),
    channels: ranked(channels, 8),
    states: ranked(states, 10),
    cities: ranked(cities, 10),
    codes: [...codes.values()].sort((a, b) => b.sales - a.sales).slice(0, 20),
    topCustomers: ranked(people, 10),
    truncated,
  };
}

function titleCase(s: string): string {
  return s.trim().toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase());
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export async function storeSales(since: string, until: string): Promise<Result<StoreSales>> {
  if (!shopSalesConfigured) return { ok: false, error: "SHOPIFY_ADMIN_TOKEN is not set" };
  try {
    const { orders, truncated } = await ordersBetween(since, until);
    return { ok: true, data: summarise(orders, since, until, truncated) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export interface StockRow { productId: number; title: string; stock: number; price: number; active: boolean }

/**
 * Live stock per product, for the Products view. The ₹0 gift products (the
 * free oils) are left out: they have their own page under Gift stock.
 */
export async function productStock(): Promise<Result<StockRow[]>> {
  if (!shopSalesConfigured) return { ok: false, error: "SHOPIFY_ADMIN_TOKEN is not set" };
  try {
    type P = { id: number; title: string; status: string; variants: { price: string; inventory_quantity?: number }[] };
    let page = await get<{ products: P[] }>("products.json?limit=250&fields=id,title,status,variants");
    const all = [...page.json.products];
    for (let i = 1; page.next && i < 10; i++) {
      page = await get<{ products: P[] }>(page.next);
      all.push(...page.json.products);
    }
    return {
      ok: true,
      data: all
        .filter((p) => p.variants.some((v) => n(v.price) > 0))
        .map((p) => ({
          productId: p.id,
          title: p.title,
          stock: p.variants.filter((v) => n(v.price) > 0).reduce((a, v) => a + n(v.inventory_quantity), 0),
          price: Math.min(...p.variants.filter((v) => n(v.price) > 0).map((v) => n(v.price))),
          active: p.status === "active",
        })),
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
