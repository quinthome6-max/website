import Link from "next/link";
import type { ReactNode } from "react";
import { btn, Notice } from "@/components/admin/ui";
import { saveMarginAction } from "@/app/admin/(protected)/sales/actions";
import { count, dateTime, money, pct, times } from "@/lib/admin/sales/format";
import { longDate, shopWindow, type SalesRange, type Window } from "@/lib/admin/sales/range";
import { productStock, shopifyOrderUrl, storeSales, type StoreSales } from "@/lib/admin/sales/shopify";
import { adSpend, adsOverview, creatives, metaAdsConfigured, tokenStatus, type Result, type TokenStatus } from "@/lib/admin/sales/meta";
import { marginEditable, marginPct } from "@/lib/admin/sales/settings";
import { cn } from "@/lib/utils";
import { BarList, Card, DeltaChip, FunnelBars, Kpi, KpiGrid, Mini, RateChip, StatStrip, Thumb, ThumbRow } from "./parts";
import { SortTable, type Column } from "./sort-table";
import { TrendChart } from "./trend-chart";
import { CreativeGallery } from "./creative-gallery";

/**
 * The Sales page's views, one per tab of the agency CRM's Sales section:
 * Overview (the CRM's Shopify "Truth"), Meta ads (its Sales Overview),
 * Creatives, and the Shopify tabs Products, Customers, Discounts, Stock and
 * Orders.
 */

const VERDANT = "var(--color-verdant)";
const CLAY = "var(--color-clay)";
const AERIAL = "var(--color-aerial-deep)";

const prev = (label: string) => (v: string | undefined) => (v ? `${label} · ${v}` : label);

/* ─── Shared notices ─────────────────────────────────────────────────────── */

function Trimmed({ range, win }: { range: SalesRange; win: Window }) {
  return (
    <Notice title={`Shopify figures cover ${longDate(win.since)} to ${longDate(win.until)}`}>
      Shopify lets this store read its last 60 days of orders, so the {range.days}-day window is trimmed to those {win.days} days. Meta-only
      views (Meta ads, Creatives) show the full window.
    </Notice>
  );
}

function Failed({ who, error }: { who: string; error: string }) {
  return (
    <Notice tone="warn" title={`${who} did not answer`}>
      {error}
    </Notice>
  );
}

function ConnectMeta({ short }: { short?: boolean }) {
  return (
    <Notice title="Connect Meta Ads to see spend, true ROAS, real CAC and net profit">
      {short ? (
        <>Store figures below are live from Shopify. Ad figures appear once META_ADS_TOKEN and META_AD_ACCOUNT_ID are set in Vercel.</>
      ) : (
        <>
          Add two variables in Vercel (Project → Settings → Environment Variables), then redeploy:{" "}
          <code>META_AD_ACCOUNT_ID</code> (the number in Ads Manager, with or without &quot;act_&quot;) and <code>META_ADS_TOKEN</code>, a
          token with <code>ads_read</code> on that ad account. The cleanest is a system user&apos;s token from Quint Home&apos;s own Business
          Manager (Business settings → Users → System users), given &quot;View performance&quot; on the ad account only.
        </>
      )}
    </Notice>
  );
}

function Footnote({ s }: { s: StoreSales }) {
  return (
    <p className="mt-6 max-w-none text-[0.72rem] leading-[1.6] text-[color:var(--color-charcoal-soft)]">
      Read live from Shopify. Every order counts except cancelled, test and duplicate PayU orders. Sales include GST and shipping, after
      discounts and refunds. A first order is a buyer&apos;s first, from a Shopify record that began in this period.
      {s.truncated && " This period has more orders than one read takes, so the figures are short: pick a shorter period."}
    </p>
  );
}

/* ─── Overview: Shopify's real sales against Meta's spend ───────────────── */

export async function OverviewView({ range, back }: { range: SalesRange; back: string }) {
  const sw = shopWindow(range);
  const [cur, before, ads, adsBefore, margin] = await Promise.all([
    storeSales(sw.win.since, sw.win.until),
    sw.prev ? storeSales(sw.prev.since, sw.prev.until) : null,
    metaAdsConfigured ? adSpend(sw.win.since, sw.win.until) : null,
    metaAdsConfigured && sw.prev ? adSpend(sw.prev.since, sw.prev.until) : null,
    marginPct(),
  ]);
  if (!cur.ok) return <Failed who="Shopify" error={cur.error} />;
  const s = cur.data;
  const p = before?.ok ? before.data : null;
  const spend = ads?.ok ? ads.data : null;
  const spendP = adsBefore?.ok ? adsBefore.data : null;

  const roas = (sales: number, sp?: { spend: number } | null) => (sp && sp.spend > 0 ? sales / sp.spend : null);
  const trueRoas = roas(s.sales, spend);
  const metaRoas = spend && spend.spend > 0 ? spend.revenue / spend.spend : null;
  const cac = spend && s.newOrders > 0 ? spend.spend / s.newOrders : null;
  const cacP = spendP && p && p.newOrders > 0 ? spendP.spend / p.newOrders : null;
  const grossMargin = margin != null ? (s.netSales * margin) / 100 : null;
  const netProfit = grossMargin != null && spend ? grossMargin - spend.spend : null;
  const netProfitP = margin != null && p && spendP ? (p.netSales * margin) / 100 - spendP.spend : null;
  const spendByDay = spend?.daily;

  return (
    <>
      {sw.trimmed && <Trimmed range={range} win={sw.win} />}
      {!metaAdsConfigured && <ConnectMeta short />}
      {ads && !ads.ok && <Failed who="Meta" error={ads.error} />}

      <KpiGrid>
        <Kpi
          label="Total sales"
          tone="primary"
          value={money(s.sales)}
          delta={<DeltaChip now={s.sales} before={p?.sales} />}
          sub={prev(`${count(s.orders)} orders · incl. GST & shipping`)(p ? `prev ${money(p.sales)}` : undefined)}
        />
        <Kpi
          label="Ad spend"
          value={spend ? money(spend.spend) : "—"}
          delta={<DeltaChip now={spend?.spend} before={spendP?.spend} neutral />}
          sub={spend ? prev("from Meta")(spendP ? `prev ${money(spendP.spend)}` : undefined) : "Meta not connected"}
        />
        <Kpi
          label="True ROAS"
          tone={trueRoas != null && trueRoas < 1 ? "bad" : "good"}
          value={times(trueRoas)}
          delta={<DeltaChip now={trueRoas} before={p ? roas(p.sales, spendP) : null} />}
          sub={metaRoas != null ? `Meta claimed ${times(metaRoas)}` : "store sales ÷ ad spend"}
        />
        {netProfit != null ? (
          <Kpi
            label="Net profit"
            tone={netProfit >= 0 ? "good" : "bad"}
            value={money(netProfit)}
            delta={<DeltaChip now={netProfit} before={netProfitP} />}
            sub={`after ad spend · ${margin}% margin`}
          />
        ) : grossMargin != null ? (
          <Kpi label="Gross margin" tone="good" value={money(grossMargin)} sub={`at ${margin}% of net sales`} />
        ) : (
          <Kpi label="Net profit" value="—" sub="set your margin below" />
        )}
        <Kpi
          label="Real CAC"
          value={money(cac)}
          delta={<DeltaChip now={cac} before={cacP} lowerIsBetter />}
          sub={`ad spend ÷ ${count(s.newOrders)} new customers`}
        />
        <Kpi
          label="AOV"
          value={money(s.aov)}
          delta={<DeltaChip now={s.aov} before={p?.aov} />}
          sub={`${count(s.units)} units sold`}
        />
      </KpiGrid>

      <StatStrip
        items={[
          { label: "New-customer revenue", value: pct(s.newRevenuePct) },
          { label: "Repeat rate", value: pct(s.repeatRate) },
          { label: "Refund rate", value: pct(s.refundRate), tone: (s.refundRate ?? 0) > 8 ? "bad" : undefined },
          { label: "Discount rate", value: pct(s.discountRate), tone: (s.discountRate ?? 0) > 15 ? "bad" : undefined },
          { label: "Unfulfilled", value: count(s.unfulfilled), tone: s.unfulfilled > 0 ? "bad" : "good" },
          { label: "Free oils sent", value: count(s.freeGifts) },
        ]}
      />

      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <Card title="Sales breakdown" note="from Shopify orders">
          <Breakdown s={s} margin={margin} grossMargin={grossMargin} spend={spend?.spend ?? null} netProfit={netProfit} />
        </Card>
        <Card title="Top products" note="what the ads are actually selling">
          <BarList
            rows={s.products.slice(0, 8).map((x) => ({ label: x.title, value: money(x.sales), detail: `${count(x.units)} units`, amount: x.sales }))}
          />
        </Card>
      </div>

      <Card title="Revenue, ad spend and orders" note="daily · hover a day for its figures" className="mb-5">
        <TrendChart
          rows={s.daily.map((d) => ({ date: d.date, values: spendByDay ? [d.sales, spendByDay.get(d.date) ?? 0, d.orders] : [d.sales, d.orders] }))}
          series={[
            { label: "Store sales", color: VERDANT, kind: "money", type: "bar" },
            ...(spendByDay ? [{ label: "Meta ad spend", color: CLAY, kind: "money" as const, type: "bar" as const }] : []),
            { label: "Orders", color: AERIAL, kind: "count", type: "line" },
          ]}
        />
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Where orders came from">
          <BarList rows={s.channels.map((c) => ({ label: c.label, value: money(c.sales), detail: `${c.orders}`, amount: c.sales }))} />
        </Card>
        <Card title="Top states">
          <BarList rows={s.states.slice(0, 6).map((c) => ({ label: c.label, value: money(c.sales), detail: `${c.orders}`, amount: c.sales }))} />
        </Card>
        <Card title="Margin" note="for gross margin and net profit">
          <MarginForm margin={margin} back={back} />
        </Card>
      </div>
      <Footnote s={s} />
    </>
  );
}

function Breakdown({
  s,
  margin,
  grossMargin,
  spend,
  netProfit,
}: {
  s: StoreSales;
  margin: number | null;
  grossMargin: number | null;
  spend: number | null;
  netProfit: number | null;
}) {
  const row = (label: ReactNode, value: string, strong?: boolean, soft?: boolean) => (
    <div
      className={cn(
        "flex justify-between gap-4 py-1.5 text-[0.84rem] tabular-nums",
        strong && "mt-1 border-t border-[color:var(--color-rule)] pt-2.5 font-medium",
        soft && "text-[color:var(--color-charcoal-soft)]"
      )}
    >
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
  return (
    <div>
      {row("Gross sales (products at full price)", money(s.gross))}
      {row("Discounts", `− ${money(s.discounts)}`)}
      {row("Refunds", `− ${money(s.refunds)}`)}
      {row("Shipping charged", `+ ${money(s.shipping)}`)}
      {row("Total sales", money(s.sales), true)}
      {row("GST inside the total", `− ${money(s.gst)}`, false, true)}
      {row("Shipping inside the total", `− ${money(s.shipping)}`, false, true)}
      {row("Net sales", money(s.netSales), true)}
      {grossMargin != null && row(`Gross margin at ${margin}%`, money(grossMargin))}
      {grossMargin != null && spend != null && row("Meta ad spend", `− ${money(spend)}`)}
      {netProfit != null && row("Net profit after ads", money(netProfit), true)}
    </div>
  );
}

function MarginForm({ margin, back }: { margin: number | null; back: string }) {
  if (!marginEditable) {
    return (
      <p className="text-[0.8rem] leading-[1.6] text-[color:var(--color-charcoal-soft)]">
        {margin != null ? `${margin}% (from SALES_MARGIN_PCT in Vercel).` : "Set SALES_MARGIN_PCT in Vercel to see net profit."}
      </p>
    );
  }
  return (
    <form action={saveMarginAction}>
      <input type="hidden" name="back" value={back} />
      <label className="block text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-[color:var(--color-charcoal-soft)]" htmlFor="margin">
        Gross margin, % of net sales
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="margin"
          name="margin"
          type="number"
          inputMode="decimal"
          step="0.1"
          min="1"
          max="99"
          defaultValue={margin ?? ""}
          placeholder="e.g. 55"
          className="w-28 border border-[color:var(--color-rule)] px-3 py-2 text-[0.9rem] tabular-nums focus:border-[color:var(--color-charcoal)] focus:outline-none"
        />
        <button type="submit" className={btn.secondary}>Save</button>
      </div>
      <p className="mt-3 text-[0.74rem] leading-[1.6] text-[color:var(--color-charcoal-soft)]">
        What is left of net sales after the cost of the goods, before ads. Net profit = net sales × margin − ad spend. Leave empty and save to clear.
      </p>
    </form>
  );
}

/* ─── Meta ads: the CRM's Sales Overview ─────────────────────────────────── */

const CAMPAIGN_COLUMNS: Column[] = [
  { key: "name", label: "Campaign", kind: "text", strong: true },
  { key: "spend", label: "Spend", kind: "money" },
  { key: "revenue", label: "Revenue", kind: "money", strong: true },
  { key: "roas", label: "ROAS", kind: "x", tone: { good: 2, ok: 1 } },
  { key: "purchases", label: "Purch.", kind: "count" },
  { key: "atcRate", label: "ATC %", kind: "pct", hint: "Add-to-cart rate: visits that added to cart", tone: { good: 10, ok: 5 } },
  { key: "cartConvRate", label: "Cart→buy", kind: "pct", hint: "Carts that became a sale", tone: { good: 25, ok: 10 } },
  { key: "aov", label: "AOV", kind: "money" },
  { key: "costPerPurchase", label: "Per purchase", kind: "money" },
  { key: "linkCtr", label: "Link CTR", kind: "pct", tone: { good: 1.5, ok: 0.8 } },
];

/**
 * One line on the token itself: working and until when, or refused by Meta
 * with the steps to make a new one. A refused token otherwise shows up only as
 * every Meta view failing.
 */
function MetaToken({ status }: { status: Result<TokenStatus> }) {
  if (!status.ok) return null;
  const t = status.data;
  if (!t.valid) {
    return (
      <Notice tone="warn" title={`Meta refuses the token: ${t.error ?? "not valid"}`}>
        It has been revoked or has expired, so make a new one: Business settings → Users → System users → admin → Generate new token
        (app QUINTHOME DASHBOARD APP, expiry Never, permission <code>ads_read</code>). Paste it into <code>META_ADS_TOKEN</code> in Vercel
        (Settings → Environment Variables), then redeploy. Paste it nowhere else.
      </Notice>
    );
  }
  const days = t.daysLeft;
  return (
    <Notice tone={days != null && days < 14 ? "warn" : "ok"} title={t.expiresAt ? `Meta token works · expires ${dateTime(t.expiresAt)} (${days} days)` : "Meta token works · never expires"}>
      {t.dataAccessExpiresAt ? <>Data access ends {dateTime(t.dataAccessExpiresAt)}. </> : null}
      Meta can still revoke it. If it stops working, an email goes to the alert address the same day.
    </Notice>
  );
}

export async function AdsView({ range }: { range: SalesRange }) {
  if (!metaAdsConfigured) return <ConnectMeta />;
  const [res, token] = await Promise.all([adsOverview(range.since, range.until), tokenStatus()]);
  if (!res.ok) {
    if (token.ok && !token.data.valid) return <MetaToken status={token} />;
    return <Failed who="Meta" error={`${res.error}. The ad account may not report purchases, or the token lacks access.`} />;
  }
  const { current: c, previous: p, daily, campaigns } = res.data;
  const roasOk = c.roas != null && c.roas >= 2;

  const steps = [
    { name: "Impressions", count: c.impressions, cost: `${money(c.cpm)} CPM`, color: "var(--color-charcoal-soft)" },
    { name: "Link clicks", count: c.linkClicks, cost: c.cpc != null ? `${money(c.cpc)} / click` : null, color: "var(--color-aerial)" },
    ...(c.landingViews > 0 ? [{ name: "Landing page views", count: c.landingViews, cost: null, color: AERIAL }] : []),
    { name: "Add to cart", count: c.addToCart, cost: c.costPerAtc != null ? `${money(c.costPerAtc)} / cart` : null, color: CLAY },
    ...(c.checkout > 0 ? [{ name: "Checkout started", count: c.checkout, cost: c.costPerCheckout != null ? `${money(c.costPerCheckout)} / checkout` : null, color: "var(--color-clay-text)" }] : []),
    { name: "Purchases", count: c.purchases, cost: c.costPerPurchase != null ? `${money(c.costPerPurchase)} CAC` : null, color: VERDANT },
  ];

  return (
    <>
      <MetaToken status={token} />
      <KpiGrid>
        <Kpi label="Revenue" tone="primary" value={money(c.revenue)} delta={<DeltaChip now={c.revenue} before={p.revenue} />} sub={`prev ${money(p.revenue)} · Meta's count`} />
        <Kpi label="Ad spend" value={money(c.spend)} delta={<DeltaChip now={c.spend} before={p.spend} neutral />} sub={`prev ${money(p.spend)}`} />
        <Kpi label="ROAS" tone={c.roas != null && c.roas < 1 ? "bad" : "good"} value={times(c.roas)} delta={<DeltaChip now={c.roas} before={p.roas} />} sub={`prev ${times(p.roas)}`} />
        <Kpi label="Purchases" value={count(c.purchases)} delta={<DeltaChip now={c.purchases} before={p.purchases} />} sub={`prev ${count(p.purchases)}`} />
        <Kpi label="Add to cart" value={count(c.addToCart)} delta={<DeltaChip now={c.addToCart} before={p.addToCart} />} sub={`prev ${count(p.addToCart)}`} />
        <Kpi label="Avg order value" value={money(c.aov)} delta={<DeltaChip now={c.aov} before={p.aov} />} sub={`prev ${money(p.aov)}`} />
      </KpiGrid>

      <Card title="Conversion funnel" note="where customers drop off" className="mb-5">
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <RateChip label="Add-to-cart rate" value={c.atcRate} hint="visits → cart" good={10} ok={5} />
          <RateChip label="Cart → purchase" value={c.cartConvRate} hint="cart → sale" good={25} ok={10} />
          <RateChip label="Overall CVR" value={c.purchaseRate} hint="visit → sale" good={3} ok={1} />
          <RateChip label="Link CTR" value={c.linkCtr} hint="impression → click" good={1.5} ok={0.8} />
        </div>
        <FunnelBars steps={steps} />
      </Card>

      <div className="mb-5 grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card title="Spend vs revenue" note="daily · Meta's figures">
          <TrendChart
            rows={daily.map((d) => ({ date: d.date, values: [d.revenue, d.spend, d.purchases] }))}
            series={[
              { label: "Revenue", color: VERDANT, kind: "money", type: "bar" },
              { label: "Spend", color: CLAY, kind: "money", type: "bar" },
              { label: "Purchases", color: AERIAL, kind: "count", type: "line" },
            ]}
          />
        </Card>
        <Card title="Efficiency" note="cost per step">
          <div className="grid grid-cols-2 gap-2.5">
            <Mini label="CPM" value={money(c.cpm)} />
            <Mini label="Cost / click" value={money(c.cpc)} />
            <Mini label="Cost / add-to-cart" value={money(c.costPerAtc)} />
            <Mini label="Cost / checkout" value={money(c.costPerCheckout)} />
            <Mini label="Cost / purchase (CAC)" value={money(c.costPerPurchase)} />
            <Mini label="ROAS health" value={c.roas == null ? "—" : roasOk ? "Healthy" : "Below 2×"} tone={c.roas == null ? undefined : roasOk ? "good" : "bad"} />
          </div>
        </Card>
      </div>

      <Card title="Campaign performance" note="click a column to sort" flush>
        <SortTable
          columns={CAMPAIGN_COLUMNS}
          rows={campaigns.map((r) => ({
            name: r.name,
            spend: r.spend,
            revenue: r.revenue,
            roas: r.roas,
            purchases: r.purchases,
            atcRate: r.atcRate,
            cartConvRate: r.cartConvRate,
            aov: r.aov,
            costPerPurchase: r.costPerPurchase,
            linkCtr: r.linkCtr,
          }))}
          initialSort={{ key: "revenue", dir: "desc" }}
          empty="No campaign spent in this period."
        />
      </Card>
      <p className="mt-6 max-w-none text-[0.72rem] leading-[1.6] text-[color:var(--color-charcoal-soft)]">
        Meta&apos;s own counts from the pixel, for {longDate(range.since)} to {longDate(range.until)}, against the {range.days} days before. They
        can differ from Shopify&apos;s orders; Overview sets the two side by side.
      </p>
    </>
  );
}

/* ─── Creatives ──────────────────────────────────────────────────────────── */

export async function CreativesView({ range }: { range: SalesRange }) {
  if (!metaAdsConfigured) return <ConnectMeta />;
  const res = await creatives(range.since, range.until);
  if (!res.ok) return <Failed who="Meta" error={`${res.error}. Try a shorter period.`} />;
  if (!res.data.length) {
    return <Notice title={`No ad spent between ${longDate(range.since)} and ${longDate(range.until)}`}>Try a longer period.</Notice>;
  }
  return <CreativeGallery creatives={res.data} />;
}

/* ─── Products ───────────────────────────────────────────────────────────── */

export async function ProductsView({ range }: { range: SalesRange }) {
  const sw = shopWindow(range);
  const [cur, stock] = await Promise.all([storeSales(sw.win.since, sw.win.until), productStock()]);
  if (!cur.ok) return <Failed who="Shopify" error={cur.error} />;
  const s = cur.data;
  const byId = new Map(stock.ok ? stock.data.map((x) => [x.productId, x]) : []);
  const max = s.products[0]?.sales || 1;

  return (
    <>
      {sw.trimmed && <Trimmed range={range} win={sw.win} />}
      {!stock.ok && <Failed who="Shopify stock" error={stock.error} />}
      <StatStrip
        items={[
          { label: "Products sold", value: count(s.products.length) },
          { label: "Product revenue", value: money(s.products.reduce((a, x) => a + x.sales, 0)) },
          { label: "Units", value: count(s.units) },
          { label: "Free oils sent", value: count(s.freeGifts) },
        ]}
      />
      {s.products.length === 0 ? (
        <Notice title="No products sold in this period">Pick a longer period above.</Notice>
      ) : (
        <ol className="space-y-3">
          {s.products.map((x, i) => {
            const st = x.productId ? byId.get(x.productId) : undefined;
            const perDay = x.units / sw.win.days;
            const cover = st && perDay > 0 ? Math.floor(st.stock / perDay) : null;
            return (
              <li key={x.productId ?? x.title} className="flex gap-4 border border-[color:var(--color-rule)] bg-[color:var(--color-white)] p-4">
                <span className="w-5 shrink-0 pt-1 text-[0.8rem] tabular-nums text-[color:var(--color-charcoal-soft)]">{i + 1}</span>
                <Thumb src={st?.image ?? null} alt={x.title} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.92rem] font-medium">{x.title}</p>
                  <div className="mt-2 h-1.5 bg-[color:var(--color-stardust-soft)]">
                    <div className="h-full bg-[color:var(--color-verdant)]" style={{ width: `${Math.max(3, (x.sales / max) * 100)}%` }} />
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                    <Box2 label={`Revenue · ${pct(x.share)}`} value={money(x.sales)} strong />
                    <Box2 label="Units sold" value={count(x.units)} />
                    <Box2 label="Orders" value={count(x.orders)} />
                    <Box2 label="Avg price" value={money(x.avgPrice)} />
                    <Box2
                      label={st ? (st.stock <= 0 ? "Out of stock" : "In stock") : "Stock"}
                      value={st ? count(st.stock) : "—"}
                      tone={st ? (st.stock <= 0 ? "bad" : st.stock < 10 ? "warn" : "ok") : undefined}
                    />
                    <Box2 label="Days of cover" value={cover != null ? `${cover} days` : "—"} tone={cover != null && cover <= 14 ? "bad" : undefined} />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <Footnote s={s} />
    </>
  );
}

function Box2({ label, value, tone, strong }: { label: string; value: string; tone?: "ok" | "warn" | "bad"; strong?: boolean }) {
  return (
    <div
      className={cn(
        "border px-3 py-2",
        tone === "bad" ? "border-[color:var(--color-clay-text)]/40 bg-[color:var(--color-clay-text)]/5" : tone === "warn" ? "border-[color:var(--color-clay)]/40" : "border-[color:var(--color-rule)]",
        strong && "bg-[color:var(--color-stardust-soft)]/60"
      )}
    >
      <p className={cn("text-[0.9rem] tabular-nums", strong && "font-medium", tone === "bad" && "text-[color:var(--color-clay-text)]")}>{value}</p>
      <p className="text-[0.6rem] uppercase tracking-[0.14em] text-[color:var(--color-charcoal-soft)]">{label}</p>
    </div>
  );
}

/* ─── Customers ──────────────────────────────────────────────────────────── */

export async function CustomersView({ range }: { range: SalesRange }) {
  const sw = shopWindow(range);
  const cur = await storeSales(sw.win.since, sw.win.until);
  if (!cur.ok) return <Failed who="Shopify" error={cur.error} />;
  const s = cur.data;
  const tallies = (rows: StoreSales["states"]) =>
    rows.map((c) => ({ label: c.label, value: money(c.sales), detail: `${c.orders} ${c.orders === 1 ? "order" : "orders"}`, amount: c.sales }));

  return (
    <>
      {sw.trimmed && <Trimmed range={range} win={sw.win} />}
      <KpiGrid>
        <Kpi label="New customers" tone="primary" value={count(s.newCustomers)} sub="first bought in this period" />
        <Kpi label="Repeat rate" tone="good" value={pct(s.repeatRate)} sub={`${count(s.repeatCustomers)} of ${count(s.customers)} buyers came back`} />
        <Kpi label="Avg spend / customer" value={money(s.avgSpend)} sub="in this period" />
        <Kpi label="Returning revenue" value={pct(s.returningRevenuePct)} sub={`${money(s.returningSales)} from repeat orders`} />
        <Kpi label="AOV · new" value={money(s.aovNew)} sub={`${count(s.newOrders)} first orders`} />
        <Kpi
          label="AOV · returning"
          tone={s.aovReturning != null && s.aovNew != null && s.aovReturning > s.aovNew ? "good" : undefined}
          value={money(s.aovReturning)}
          sub={`${count(s.returningOrders)} repeat orders`}
        />
      </KpiGrid>

      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <Card title="Top customers" note="by spend in this period" flush>
          <SortTable
            rank
            compact
            columns={[
              { key: "name", label: "Customer", kind: "text", strong: true },
              { key: "orders", label: "Orders", kind: "count" },
              { key: "spent", label: "Spent", kind: "money", strong: true },
            ]}
            rows={s.topCustomers.map((c) => ({ name: c.label, orders: c.orders, spent: c.sales }))}
            initialSort={{ key: "spent", dir: "desc" }}
            empty="No identifiable customers (guest checkouts)."
          />
        </Card>
        <Card title="Top states" note="by revenue">
          <BarList rows={tallies(s.states)} />
        </Card>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Top cities" note="by revenue">
          <BarList rows={tallies(s.cities)} />
        </Card>
        <Card title="Where orders came from">
          <BarList rows={tallies(s.channels)} />
        </Card>
      </div>
      <Footnote s={s} />
    </>
  );
}

/* ─── Discounts ──────────────────────────────────────────────────────────── */

export async function DiscountsView({ range }: { range: SalesRange }) {
  const sw = shopWindow(range);
  const cur = await storeSales(sw.win.since, sw.win.until);
  if (!cur.ok) return <Failed who="Shopify" error={cur.error} />;
  const s = cur.data;
  const lift = s.aovWithCode != null && s.aovWithoutCode ? ((s.aovWithCode - s.aovWithoutCode) / s.aovWithoutCode) * 100 : null;

  return (
    <>
      {sw.trimmed && <Trimmed range={range} win={sw.win} />}
      <KpiGrid cols={4}>
        <Kpi label="Discounts given" tone="primary" value={money(s.discounts)} sub="total in this period" />
        <Kpi label="Discount rate" tone={(s.discountRate ?? 0) > 15 ? "bad" : undefined} value={pct(s.discountRate)} sub="of gross sales · watch above 15%" />
        <Kpi label="Orders with a code" value={count(s.ordersWithCode)} sub={`${pct(s.orders ? (s.ordersWithCode / s.orders) * 100 : null)} of orders`} />
        <Kpi
          label="Code AOV lift"
          tone={lift == null ? undefined : lift < 0 ? "bad" : "good"}
          value={lift == null ? "—" : `${lift >= 0 ? "+" : ""}${pct(lift)}`}
          sub={lift == null ? "needs orders with and without a code" : lift < 0 ? "codes lower the basket" : "bigger basket with a code"}
        />
      </KpiGrid>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card title="Discount code performance" note="by revenue driven" flush>
          <SortTable
            compact
            columns={[
              { key: "code", label: "Code", kind: "text", strong: true },
              { key: "uses", label: "Uses", kind: "count" },
              { key: "discount", label: "Discount", kind: "money" },
              { key: "revenue", label: "Revenue", kind: "money", strong: true },
              { key: "aov", label: "AOV", kind: "money" },
            ]}
            rows={s.codes.map((c) => ({ code: c.label, uses: c.orders, discount: c.discount, revenue: c.sales, aov: c.aov }))}
            initialSort={{ key: "revenue", dir: "desc" }}
            empty="No discount codes used in this period."
          />
        </Card>
        <Card title="With a code vs without">
          <div className="grid grid-cols-2 gap-2.5">
            <Mini label="Orders · code" value={count(s.ordersWithCode)} />
            <Mini label="Orders · no code" value={count(s.ordersWithoutCode)} />
            <Mini label="AOV · code" value={money(s.aovWithCode)} />
            <Mini label="AOV · no code" value={money(s.aovWithoutCode)} />
          </div>
        </Card>
      </div>
      <Footnote s={s} />
    </>
  );
}

/* ─── Stock ──────────────────────────────────────────────────────────────── */

export async function StockView({ range }: { range: SalesRange }) {
  const sw = shopWindow(range);
  const [cur, stock] = await Promise.all([storeSales(sw.win.since, sw.win.until), productStock()]);
  if (!stock.ok) return <Failed who="Shopify" error={stock.error} />;
  const sold = new Map(cur.ok ? cur.data.products.filter((p) => p.productId).map((p) => [p.productId as number, p.units]) : []);
  const rows = stock.data.map((x) => {
    const units = sold.get(x.productId) ?? 0;
    const perDay = units / sw.win.days;
    return { ...x, sold: units, cover: perDay > 0 ? Math.floor(x.stock / perDay) : null };
  });
  const reorder = rows.filter((r) => r.sold > 0 && r.cover != null && r.cover <= 14).sort((a, b) => (a.cover ?? 0) - (b.cover ?? 0));
  const outSelling = rows.filter((r) => r.stock <= 0 && r.sold > 0).sort((a, b) => b.sold - a.sold);
  const dead = rows.filter((r) => r.active && r.stock > 0 && r.sold === 0).sort((a, b) => b.value - a.value);
  const low = rows.filter((r) => r.stock > 0 && r.stock < 10);
  const variantsOut = rows.reduce((a, r) => a + r.variantsOut, 0);
  const value = rows.reduce((a, r) => a + r.value, 0);
  const units = rows.reduce((a, r) => a + r.stock, 0);

  const list = (items: typeof rows, render: (r: (typeof rows)[number]) => ReactNode) =>
    items.length ? <ul>{items.map(render)}</ul> : <p className="text-[0.82rem] text-[color:var(--color-charcoal-soft)]">Nothing here.</p>;

  return (
    <>
      {sw.trimmed && <Trimmed range={range} win={sw.win} />}
      {!cur.ok && <Failed who="Shopify orders" error={cur.error} />}
      <KpiGrid>
        <Kpi label="Inventory value" tone="primary" value={money(value)} sub={`${count(units)} units at selling price`} />
        <Kpi label="Products" value={count(rows.length)} sub="in the catalogue" />
        <Kpi label="Out of stock" tone={variantsOut > 0 ? "bad" : undefined} value={count(variantsOut)} sub="variants at 0" />
        <Kpi label="Low stock" value={count(low.length)} sub="under 10 units" />
        <Kpi label="Reorder now" tone={reorder.length ? "bad" : "good"} value={count(reorder.length)} sub="14 days of cover or less" />
        <Kpi label="Dead stock" value={count(dead.length)} sub="in stock, no sales" />
      </KpiGrid>

      <Card title="Reorder soon" note="selling, with little cover left" className="mb-5">
        {list(reorder, (r) => (
          <ThumbRow key={r.productId} image={r.image} title={r.title} line={`${count(r.sold)} sold · ${count(r.stock)} left`} value={`${r.cover} days`} valueNote="cover left" danger />
        ))}
      </Card>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Out of stock" note="but still selling">
          {list(outSelling, (r) => (
            <ThumbRow key={r.productId} image={r.image} title={r.title} line={`${count(r.sold)} sold in this period`} value="0 left" danger />
          ))}
        </Card>
        <Card title="Dead stock" note="in stock, no sales in this period">
          {list(dead, (r) => (
            <ThumbRow key={r.productId} image={r.image} title={r.title} line={`${count(r.stock)} units idle`} value={money(r.value)} valueNote="tied up" />
          ))}
        </Card>
      </div>
      <p className="mt-6 max-w-none text-[0.72rem] leading-[1.6] text-[color:var(--color-charcoal-soft)]">
        Live stock from Shopify, at selling price. Cover is stock on hand at this period&apos;s selling pace. The free oils sent with diffusers
        are kept apart: see <Link href="/admin/gift-stock" className="underline underline-offset-4">Gift stock</Link>.
      </p>
    </>
  );
}

/* ─── Orders ─────────────────────────────────────────────────────────────── */

const ORDER_COLUMNS: Column[] = [
  { key: "name", label: "Order", kind: "text", strong: true },
  { key: "customer", label: "Customer", kind: "text", tagKey: "tag" },
  { key: "items", label: "Items", kind: "text" },
  { key: "date", label: "Date", kind: "date" },
  { key: "code", label: "Code", kind: "text", badge: {} },
  { key: "payment", label: "Payment", kind: "text", badge: { paid: "ok", refunded: "bad", "partially refunded": "warn", pending: "warn", authorized: "info", voided: "bad" } },
  { key: "fulfilment", label: "Fulfilment", kind: "text", badge: { fulfilled: "ok", unfulfilled: "warn", partial: "info", restocked: "muted" } },
  { key: "total", label: "Total", kind: "money", strong: true },
];

export async function OrdersView({ range }: { range: SalesRange }) {
  const sw = shopWindow(range);
  const cur = await storeSales(sw.win.since, sw.win.until);
  if (!cur.ok) return <Failed who="Shopify" error={cur.error} />;
  const s = cur.data;
  return (
    <>
      {sw.trimmed && <Trimmed range={range} win={sw.win} />}
      <KpiGrid cols={4}>
        <Kpi label="Orders" tone="primary" value={count(s.orders)} sub={`${money(s.sales)} in this period`} />
        <Kpi label="Repeat rate" tone="good" value={pct(s.orders ? (s.returningOrders / s.orders) * 100 : null)} sub={`${count(s.returningOrders)} repeat orders`} />
        <Kpi label="Refund rate" tone={(s.refundRate ?? 0) > 8 ? "bad" : undefined} value={pct(s.refundRate)} sub={`${count(s.refundedOrders)} orders refunded`} />
        <Kpi label="Unfulfilled" tone={s.unfulfilled > 0 ? "bad" : "good"} value={count(s.unfulfilled)} sub="awaiting shipment" />
      </KpiGrid>
      <Card title="Revenue and orders" note="daily · hover a day for its figures" className="mb-5">
        <TrendChart
          rows={s.daily.map((d) => ({ date: d.date, values: [d.sales, d.orders] }))}
          series={[
            { label: "Revenue", color: VERDANT, kind: "money", type: "bar" },
            { label: "Orders", color: AERIAL, kind: "count", type: "line" },
          ]}
        />
      </Card>
      <Card title="Recent orders" note={`latest ${Math.min(60, s.recent.length)} · opens in Shopify`} flush>
        <SortTable
          columns={ORDER_COLUMNS}
          rows={s.recent.map((o) => ({
            href: shopifyOrderUrl(o.id),
            name: o.name,
            customer: o.customer,
            tag: o.repeat ? "repeat" : null,
            items: o.itemsText,
            date: o.createdAt,
            code: o.code,
            payment: o.payment,
            fulfilment: o.fulfilment,
            total: o.total,
          }))}
          initialSort={{ key: "date", dir: "desc" }}
          empty="No orders in this period."
        />
      </Card>
      <Footnote s={s} />
    </>
  );
}
