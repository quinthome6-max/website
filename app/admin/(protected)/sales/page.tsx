import Link from "next/link";
import type { ReactNode } from "react";
import { Box, Figure, Notice, PageHeader } from "@/components/admin/ui";
import { BarList, DailyBars, Delta, FunnelStep, td, th } from "@/components/admin/sales/parts";
import { requireStaff } from "@/lib/admin/session";
import { PRESETS, salesRange, type SalesRange } from "@/lib/admin/sales/range";
import { productStock, storeSales, type StoreSales } from "@/lib/admin/sales/shopify";
import { adSpend, adsOverview, creatives, metaAdsConfigured, type AdStats } from "@/lib/admin/sales/meta";
import { cn, formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

/**
 * Sales: the store's real sales from Shopify beside what Meta spent and says
 * it sold, the same reading as the agency CRM's Sales tab, for this one store.
 * Everything is read live on each visit; nothing is stored.
 */

const VIEWS = [
  { key: "overview", label: "Overview", blurb: "Real sales from Shopify against Meta ad spend: what the ads really return." },
  { key: "ads", label: "Meta ads", blurb: "What Meta says its ads did: spend, the path to purchase, and each campaign." },
  { key: "creatives", label: "Creatives", blurb: "Which ad designs sell, ranked by spend, with their return and hook rate." },
  { key: "products", label: "Products", blurb: "What is selling, how fast, and what is in stock but not moving." },
  { key: "customers", label: "Customers", blurb: "New and returning buyers, where they are, and the discount codes they used." },
] as const;
type View = (typeof VIEWS)[number]["key"];

const money = (n: number | null | undefined) => (n == null ? "—" : formatINR(n));
const count = (n: number | null | undefined) => (n == null ? "—" : Math.round(n).toLocaleString("en-IN"));
const pct = (n: number | null | undefined) => (n == null ? "—" : `${n.toFixed(n < 10 ? 1 : 0)}%`);
const times = (n: number | null | undefined) => (n == null ? "—" : `${n.toFixed(2)}×`);

const VERDANT = "var(--color-verdant)";
const CLAY = "var(--color-clay)";

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; range?: string }>;
}) {
  await requireStaff();
  const q = await searchParams;
  const view: View = VIEWS.find((v) => v.key === q.view)?.key ?? "overview";
  const range = salesRange(q.range);
  const href = (v: string, r: string) => `/admin/sales?view=${v}&range=${r}`;
  const vsLabel = range.days === 1 ? "vs yesterday" : `vs previous ${range.days} days`;

  return (
    <>
      <PageHeader
        eyebrow={`Sales · ${range.days === 1 ? "today" : `last ${range.label}`}`}
        title="Sales"
        description={VIEWS.find((v) => v.key === view)?.blurb}
        actions={
          <nav aria-label="Period" className="flex flex-wrap gap-1">
            {PRESETS.map((p) => (
              <Link
                key={p.key}
                href={href(view, p.key)}
                aria-current={p.key === range.key ? "true" : undefined}
                className={cn(
                  "border px-3 py-1.5 text-[0.62rem] font-medium uppercase tracking-[0.18em] transition-colors",
                  p.key === range.key
                    ? "border-[color:var(--color-verdant)] bg-[color:var(--color-verdant)] text-[color:var(--color-ivory)]"
                    : "border-[color:var(--color-rule)] bg-[color:var(--color-white)] hover:border-[color:var(--color-charcoal)]/40"
                )}
              >
                {p.label}
              </Link>
            ))}
          </nav>
        }
      />

      <nav aria-label="Sales views" className="mb-7 flex gap-1 overflow-x-auto border-b border-[color:var(--color-rule)] [scrollbar-width:none]">
        {VIEWS.map((v) => (
          <Link
            key={v.key}
            href={href(v.key, range.key)}
            aria-current={v.key === view ? "page" : undefined}
            className={cn(
              "-mb-px shrink-0 border-b-2 px-4 py-2.5 text-[0.68rem] font-medium uppercase tracking-[0.18em] transition-colors",
              v.key === view
                ? "border-[color:var(--color-verdant)] text-[color:var(--color-charcoal)]"
                : "border-transparent text-[color:var(--color-charcoal-soft)] hover:text-[color:var(--color-charcoal)]"
            )}
          >
            {v.label}
          </Link>
        ))}
      </nav>

      {view === "overview" && <Overview range={range} vsLabel={vsLabel} />}
      {view === "ads" && <Ads range={range} vsLabel={vsLabel} />}
      {view === "creatives" && <Creatives range={range} />}
      {view === "products" && <Products range={range} />}
      {view === "customers" && <Customers range={range} />}
    </>
  );
}

/* ─── Overview: Shopify's real sales against Meta's spend ───────────────── */

async function Overview({ range, vsLabel }: { range: SalesRange; vsLabel: string }) {
  const [cur, before, ads] = await Promise.all([
    storeSales(range.since, range.until),
    range.prev ? storeSales(range.prev.since, range.prev.until) : null,
    metaAdsConfigured ? adSpend(range.since, range.until) : null,
  ]);
  if (!cur.ok) return <ShopifyError error={cur.error} />;
  const s = cur.data;
  const p = before?.ok ? before.data : null;
  const spend = ads?.ok ? ads.data : null;
  const trueRoas = spend && spend.spend > 0 ? s.sales / spend.spend : null;
  const metaRoas = spend && spend.spend > 0 ? spend.revenue / spend.spend : null;
  const cac = spend && s.newOrders > 0 ? spend.spend / s.newOrders : null;

  return (
    <>
      {!metaAdsConfigured && <ConnectMeta short />}
      {ads && !ads.ok && <Notice tone="warn" title="Meta did not answer">{ads.error}</Notice>}

      <Box className="mb-6">
        <div className="grid grid-cols-2 gap-x-6 gap-y-6 md:grid-cols-3 xl:grid-cols-6">
          <Figure label="Total sales" value={money(s.sales)} hint={<Delta now={s.sales} before={p?.sales ?? null} label={vsLabel} />} />
          <Figure label="Orders" value={count(s.orders)} hint={<Delta now={s.orders} before={p?.orders ?? null} label={vsLabel} />} />
          <Figure label="Average order" value={money(s.aov)} hint={<Delta now={s.aov} before={p?.aov ?? null} label={vsLabel} />} />
          <Figure label="Meta ad spend" value={spend ? money(spend.spend) : "—"} hint={spend ? "from Ads Manager" : "not connected"} />
          <Figure
            label="True ROAS"
            value={times(trueRoas)}
            hint={metaRoas != null ? `Meta claims ${times(metaRoas)}` : "store sales ÷ ad spend"}
            tone={trueRoas != null && trueRoas < 1 ? "warn" : undefined}
          />
          <Figure label="Real CAC" value={money(cac)} hint={`per first order · ${count(s.newOrders)}`} />
        </div>
      </Box>

      <Box title="Day by day" className="mb-6">
        <DailyBars
          rows={s.daily.map((d) => ({ date: d.date, values: spend ? [d.sales, spend.daily.get(d.date) ?? 0] : [d.sales] }))}
          series={spend ? [{ label: "Store sales", color: VERDANT }, { label: "Meta ad spend", color: CLAY }] : [{ label: "Store sales", color: VERDANT }]}
          format={money}
        />
      </Box>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Box title="Sales breakdown">
          <Breakdown s={s} />
        </Box>
        <Box title="Best sellers" action={<span className="text-[0.7rem] text-[color:var(--color-charcoal-soft)]">{count(s.units)} units</span>}>
          <BarList
            rows={s.products.slice(0, 6).map((x) => ({ label: x.title, value: money(x.sales), detail: `${count(x.units)} sold`, amount: x.sales }))}
          />
        </Box>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Box title="Where orders came from">
          <BarList rows={s.channels.map((c) => ({ label: c.label, value: money(c.sales), detail: `${c.orders}`, amount: c.sales }))} />
        </Box>
        <Box title="New vs returning">
          <div className="grid grid-cols-2 gap-5">
            <Figure label="First orders" value={count(s.newOrders)} hint={money(s.newSales)} />
            <Figure label="Repeat orders" value={count(s.returningOrders)} hint={money(s.returningSales)} />
          </div>
          <p className="mt-4 text-[0.76rem] leading-[1.6] text-[color:var(--color-charcoal-soft)]">
            A first order is one from a customer Shopify first saw in this period.
          </p>
        </Box>
        <Box title="Top states">
          <BarList rows={s.states.slice(0, 6).map((c) => ({ label: c.label, value: money(c.sales), detail: `${c.orders}`, amount: c.sales }))} />
        </Box>
      </div>
      <Footnote s={s} />
    </>
  );
}

function Breakdown({ s }: { s: StoreSales }) {
  const row = (label: string, value: string, strong?: boolean) => (
    <div className={cn("flex justify-between py-2 text-[0.84rem] tabular-nums", strong && "border-t border-[color:var(--color-rule)] font-medium")}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
  return (
    <div>
      {row("Products at full price", money(s.gross))}
      {row("Discounts", `− ${money(s.discounts)}`)}
      {row("Shipping charged", `+ ${money(s.shipping)}`)}
      {s.refunds > 0 && row("Refunded", `− ${money(s.refunds)}`)}
      {row("Total sales", money(s.sales), true)}
      <p className="mt-2 text-[0.76rem] text-[color:var(--color-charcoal-soft)]">
        GST inside that total: {money(s.gst)}. Free oils sent with diffusers: {count(s.freeGifts)}.
      </p>
    </div>
  );
}

/* ─── Meta ads: spend, funnel, campaigns ────────────────────────────────── */

async function Ads({ range, vsLabel }: { range: SalesRange; vsLabel: string }) {
  if (!metaAdsConfigured) return <ConnectMeta />;
  const res = await adsOverview(range.since, range.until);
  if (!res.ok) return <Notice tone="warn" title="Meta did not answer">{res.error}</Notice>;
  const { current: c, previous: p, daily, campaigns } = res.data;
  const k = (label: string, value: string, now: number | null, before: number | null, lowerIsBetter = false) => (
    <Figure label={label} value={value} hint={<Delta now={now} before={before} lowerIsBetter={lowerIsBetter} label={vsLabel} />} />
  );

  return (
    <>
      <Box className="mb-6">
        <div className="grid grid-cols-2 gap-x-6 gap-y-6 md:grid-cols-3 xl:grid-cols-6">
          {k("Spend", money(c.spend), c.spend, p.spend)}
          {k("Purchases", count(c.purchases), c.purchases, p.purchases)}
          {k("Sales Meta claims", money(c.revenue), c.revenue, p.revenue)}
          {k("ROAS", times(c.roas), c.roas, p.roas)}
          {k("Cost per purchase", money(c.costPerPurchase), c.costPerPurchase, p.costPerPurchase, true)}
          {k("Add to carts", count(c.addToCart), c.addToCart, p.addToCart)}
        </div>
      </Box>

      <Box title="The path to purchase" className="mb-6" padded={false}>
        <div className="flex flex-col md:flex-row">
          <FunnelStep label="Impressions" count={count(c.impressions)} cost={`${money(c.cpm)} CPM`} />
          <FunnelStep label="Link clicks" count={count(c.linkClicks)} rate={pct(c.linkCtr)} cost={c.cpc != null ? `${money(c.cpc)} each` : null} />
          <FunnelStep label="Landing page views" count={count(c.landingViews)} rate={c.linkClicks ? pct((c.landingViews / c.linkClicks) * 100) : null} />
          <FunnelStep label="Add to cart" count={count(c.addToCart)} rate={pct(c.atcRate)} cost={c.costPerAtc != null ? `${money(c.costPerAtc)} each` : null} />
          <FunnelStep label="Checkout" count={count(c.checkout)} rate={pct(c.checkoutRate)} />
          <FunnelStep label="Purchase" count={count(c.purchases)} rate={pct(c.payRate)} cost={c.costPerPurchase != null ? `${money(c.costPerPurchase)} each` : null} last />
        </div>
        <p className="max-w-none border-t border-[color:var(--color-rule)] px-4 py-3 text-[0.74rem] leading-[1.6] text-[color:var(--color-charcoal-soft)]">
          Each rate is from the step before. Visit to purchase: {pct(c.purchaseRate)}. These are Meta&apos;s own counts from the pixel, so
          they can differ from the orders in Shopify.
        </p>
      </Box>

      <Box title="Spend and the sales Meta claims, by day" className="mb-6">
        <DailyBars
          rows={daily.map((d) => ({ date: d.date, values: [d.revenue, d.spend] }))}
          series={[{ label: "Sales Meta claims", color: VERDANT }, { label: "Spend", color: CLAY }]}
          format={money}
        />
      </Box>

      <Box title="Campaigns" padded={false}>
        <CampaignTable rows={campaigns} />
      </Box>
    </>
  );
}

function CampaignTable({ rows }: { rows: (AdStats & { id: string; name: string })[] }) {
  if (!rows.length) return <p className="px-5 py-6 text-[0.82rem] text-[color:var(--color-charcoal-soft)]">No campaign spent in this period.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[46rem] text-[0.82rem]">
        <thead className="border-b border-[color:var(--color-rule)]">
          <tr>
            <th className={th}>Campaign</th>
            <th className={th}>Spend</th>
            <th className={th}>Purchases</th>
            <th className={th}>Sales claimed</th>
            <th className={th}>ROAS</th>
            <th className={th}>Per purchase</th>
            <th className={th}>Link CTR</th>
            <th className={th}>Add to cart</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-[color:var(--color-rule)] last:border-0">
              <td className={cn(td, "max-w-[18rem] font-sans")}>{r.name}</td>
              <td className={td}>{money(r.spend)}</td>
              <td className={td}>{count(r.purchases)}</td>
              <td className={td}>{money(r.revenue)}</td>
              <td className={cn(td, r.roas != null && r.roas < 1 && "text-[color:var(--color-clay-text)]")}>{times(r.roas)}</td>
              <td className={td}>{money(r.costPerPurchase)}</td>
              <td className={td}>{pct(r.linkCtr)}</td>
              <td className={td}>{count(r.addToCart)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ─── Creatives: which designs sell ─────────────────────────────────────── */

async function Creatives({ range }: { range: SalesRange }) {
  if (!metaAdsConfigured) return <ConnectMeta />;
  const res = await creatives(range.since, range.until);
  if (!res.ok) return <Notice tone="warn" title="Meta did not answer">{res.error}</Notice>;
  if (!res.data.length) return <Notice title="No ad spent in this period">Pick a longer period above.</Notice>;
  return (
    <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {res.data.map((a) => (
        <li key={a.adId} className="flex flex-col border border-[color:var(--color-rule)] bg-[color:var(--color-white)]">
          <div className="relative aspect-square bg-[color:var(--color-stardust-soft)]">
            {a.image && (
              // Meta's CDN, signed and short-lived: not worth routing through next/image.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={a.image} alt={a.adName} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            )}
            <span className="absolute left-3 top-3 bg-[color:var(--color-white)]/90 px-2 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.18em]">
              {a.isVideo ? "Video" : "Image"}
              {a.status ? ` · ${a.status.toLowerCase().replace(/_/g, " ")}` : ""}
            </span>
          </div>
          <div className="flex flex-1 flex-col p-4">
            <p className="line-clamp-2 text-[0.86rem] font-medium leading-snug">{a.adName}</p>
            <p className="mt-0.5 truncate text-[0.72rem] text-[color:var(--color-charcoal-soft)]">{a.campaign}</p>
            <dl className="mt-4 grid grid-cols-3 gap-x-3 gap-y-3 text-[0.8rem] tabular-nums">
              <Stat label="Spend" value={money(a.spend)} />
              <Stat label="ROAS" value={times(a.roas)} warn={a.roas != null && a.roas < 1} />
              <Stat label="Purchases" value={count(a.purchases)} />
              <Stat label="Link CTR" value={pct(a.linkCtr)} />
              <Stat label="Per purchase" value={money(a.costPerPurchase)} />
              <Stat label={a.isVideo ? "Hook rate" : "Add to cart"} value={a.isVideo ? pct(a.hookRate) : count(a.addToCart)} />
            </dl>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div>
      <dt className="text-[0.56rem] font-medium uppercase tracking-[0.18em] text-[color:var(--color-charcoal-soft)]">{label}</dt>
      <dd className={cn("mt-0.5", warn && "text-[color:var(--color-clay-text)]")}>{value}</dd>
    </div>
  );
}

/* ─── Products: sellers, stock, what is not moving ─────────────────────── */

async function Products({ range }: { range: SalesRange }) {
  const [cur, stock] = await Promise.all([storeSales(range.since, range.until), productStock()]);
  if (!cur.ok) return <ShopifyError error={cur.error} />;
  const s = cur.data;
  const byId = new Map(stock.ok ? stock.data.map((p) => [p.productId, p]) : []);
  const sold = new Set(s.products.map((p) => p.productId).filter(Boolean));
  const idle = stock.ok ? stock.data.filter((p) => p.active && p.stock > 0 && !sold.has(p.productId)) : [];
  const perDay = (units: number) => units / range.days;
  const productSales = s.products.reduce((a, x) => a + x.sales, 0);

  return (
    <>
      {!stock.ok && <Notice tone="warn" title="Stock could not be read">{stock.error}</Notice>}
      <Box title="Sold in this period" className="mb-6" padded={false}>
        {s.products.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-[0.82rem]">
              <thead className="border-b border-[color:var(--color-rule)]">
                <tr>
                  <th className={th}>Product</th>
                  <th className={th}>Units</th>
                  <th className={th}>Sales</th>
                  <th className={th}>Share</th>
                  <th className={th}>Orders</th>
                  <th className={th}>In stock</th>
                  <th className={th}>Days of stock</th>
                </tr>
              </thead>
              <tbody>
                {s.products.map((p) => {
                  const st = p.productId ? byId.get(p.productId) : undefined;
                  const days = st && perDay(p.units) > 0 ? Math.floor(st.stock / perDay(p.units)) : null;
                  return (
                    <tr key={p.productId ?? p.title} className="border-b border-[color:var(--color-rule)] last:border-0">
                      <td className={cn(td, "font-sans")}>{p.title}</td>
                      <td className={td}>{count(p.units)}</td>
                      <td className={td}>{money(p.sales)}</td>
                      <td className={td}>{pct(productSales ? (p.sales / productSales) * 100 : null)}</td>
                      <td className={td}>{count(p.orders)}</td>
                      <td className={cn(td, st && st.stock <= 3 && "text-[color:var(--color-clay-text)]")}>{st ? count(st.stock) : "—"}</td>
                      <td className={cn(td, days != null && days <= 14 && "text-[color:var(--color-clay-text)]")}>{days != null ? `${days} days` : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-5 py-6 text-[0.82rem] text-[color:var(--color-charcoal-soft)]">No orders in this period.</p>
        )}
        <p className="max-w-none border-t border-[color:var(--color-rule)] px-4 py-3 text-[0.74rem] leading-[1.6] text-[color:var(--color-charcoal-soft)]">
          Days of stock is what is on hand at this period&apos;s selling pace. Red: three or fewer left, or two weeks or less. Free
          oils sent with diffusers ({count(s.freeGifts)}) are not counted here; see Gift stock.
        </p>
      </Box>

      <Box title="In stock, not sold in this period">
        <BarList
          empty="Every product in stock sold at least once."
          rows={idle
            .sort((a, b) => b.stock * b.price - a.stock * a.price)
            .map((p) => ({ label: p.title, value: `${count(p.stock)} in stock`, detail: money(p.stock * p.price), amount: p.stock * p.price }))}
        />
      </Box>
      <Footnote s={s} />
    </>
  );
}

/* ─── Customers: who buys, where, with which codes ──────────────────────── */

async function Customers({ range }: { range: SalesRange }) {
  const cur = await storeSales(range.since, range.until);
  if (!cur.ok) return <ShopifyError error={cur.error} />;
  const s = cur.data;
  const tallyRows = (rows: StoreSales["states"]) =>
    rows.map((c) => ({ label: c.label, value: money(c.sales), detail: `${c.orders} ${c.orders === 1 ? "order" : "orders"}`, amount: c.sales }));

  return (
    <>
      <Box className="mb-6">
        <div className="grid grid-cols-2 gap-x-6 gap-y-6 md:grid-cols-4">
          <Figure label="Buyers" value={count(s.customers)} hint={`${count(s.orders)} orders`} />
          <Figure label="First orders" value={count(s.newOrders)} hint={pct(s.orders ? (s.newOrders / s.orders) * 100 : null) + " of orders"} />
          <Figure label="Repeat orders" value={count(s.returningOrders)} hint={money(s.returningSales)} />
          <Figure label="Bought twice or more" value={count(s.repeatCustomers)} hint="in this period" />
        </div>
      </Box>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Box title="Top states">
          <BarList rows={tallyRows(s.states)} />
        </Box>
        <Box title="Top cities">
          <BarList rows={tallyRows(s.cities)} />
        </Box>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Box title="Discount codes" padded={false}>
          {s.codes.length ? (
            <table className="w-full text-[0.82rem]">
              <thead className="border-b border-[color:var(--color-rule)]">
                <tr>
                  <th className={th}>Code</th>
                  <th className={th}>Orders</th>
                  <th className={th}>Given away</th>
                  <th className={th}>Sales</th>
                </tr>
              </thead>
              <tbody>
                {s.codes.map((c) => (
                  <tr key={c.label} className="border-b border-[color:var(--color-rule)] last:border-0">
                    <td className={cn(td, "font-sans")}>{c.label}</td>
                    <td className={td}>{count(c.orders)}</td>
                    <td className={td}>{money(c.discount)}</td>
                    <td className={td}>{money(c.sales)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="px-5 py-6 text-[0.82rem] text-[color:var(--color-charcoal-soft)]">No discount code was used in this period.</p>
          )}
        </Box>
        <Box title="Top customers" padded={false}>
          {s.topCustomers.length ? (
            <table className="w-full text-[0.82rem]">
              <thead className="border-b border-[color:var(--color-rule)]">
                <tr>
                  <th className={th}>Customer</th>
                  <th className={th}>Orders</th>
                  <th className={th}>Spent</th>
                </tr>
              </thead>
              <tbody>
                {s.topCustomers.map((c, i) => (
                  <tr key={i} className="border-b border-[color:var(--color-rule)] last:border-0">
                    <td className={cn(td, "font-sans")}>{c.label}</td>
                    <td className={td}>{count(c.orders)}</td>
                    <td className={td}>{money(c.sales)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="px-5 py-6 text-[0.82rem] text-[color:var(--color-charcoal-soft)]">No orders in this period.</p>
          )}
        </Box>
      </div>
      <Footnote s={s} />
    </>
  );
}

/* ─── Shared ────────────────────────────────────────────────────────────── */

function ShopifyError({ error }: { error: string }) {
  return (
    <Notice tone="warn" title="Shopify did not answer">
      {error}
    </Notice>
  );
}

function Footnote({ s }: { s: StoreSales }): ReactNode {
  return (
    <p className="mt-6 text-[0.74rem] leading-[1.6] text-[color:var(--color-charcoal-soft)]">
      Read live from Shopify. Counts every order except cancelled, test and duplicate PayU orders; sales include GST and shipping, after
      discounts and refunds. Periods reach back 60 days at most.
      {s.truncated && " This period has more orders than one read takes, so the figures are short: pick a shorter period."}
    </p>
  );
}

function ConnectMeta({ short }: { short?: boolean }) {
  return (
    <Notice title="Connect Meta Ads to see spend, true ROAS and cost per customer">
      {short ? (
        <>Store sales below are live from Shopify. Ad figures appear once META_ADS_TOKEN and META_AD_ACCOUNT_ID are set in Vercel.</>
      ) : (
        <>
          Add two variables in Vercel (Project → Settings → Environment Variables), then redeploy:{" "}
          <code>META_AD_ACCOUNT_ID</code> (the number in Ads Manager, with or without &quot;act_&quot;) and <code>META_ADS_TOKEN</code>, a
          token with <code>ads_read</code> on that ad account. The cleanest token is a system user&apos;s from Quint Home&apos;s own Business
          Manager (Business settings → Users → System users), given &quot;View performance&quot; on the ad account only.
        </>
      )}
    </Notice>
  );
}
