import Link from "next/link";
import { PageHeader } from "@/components/admin/ui";
import {
  AdsView,
  CreativesView,
  CustomersView,
  DiscountsView,
  OrdersView,
  OverviewView,
  ProductsView,
  StockView,
} from "@/components/admin/sales/views";
import { requireStaff } from "@/lib/admin/session";
import { istToday, longDate, PRESETS, salesRange, type SalesRange } from "@/lib/admin/sales/range";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

/**
 * Sales: the agency CRM's Sales section for this one store. Shopify's real
 * sales beside what Meta spent and says it sold, the path to purchase, which
 * creatives sell, and the store's products, customers, discounts, stock and
 * orders. Everything is read live on each visit; nothing is stored.
 */

const VIEWS = [
  { key: "overview", label: "Overview", blurb: "The store's real sales from Shopify against Meta ad spend: true ROAS, real CAC and net profit." },
  { key: "ads", label: "Meta ads", blurb: "What Meta says its ads sold: revenue, ROAS, the funnel from impression to purchase, and each campaign." },
  { key: "creatives", label: "Creatives", blurb: "Which ad designs sell, ranked by ROAS, hook rate and CTR, with the real ad one click away." },
  { key: "products", label: "Products", blurb: "Every product sold: revenue, share, units, average price, stock and days of cover." },
  { key: "customers", label: "Customers", blurb: "New and repeat buyers, what each spends, and where they are." },
  { key: "discounts", label: "Discounts", blurb: "What discount codes cost and whether they grow the basket." },
  { key: "stock", label: "Stock", blurb: "Inventory value, what to reorder, what is out of stock but selling, and what is not moving." },
  { key: "orders", label: "Orders", blurb: "Orders, repeat and refund rates, what is waiting to ship, and the latest orders." },
] as const;
type View = (typeof VIEWS)[number]["key"];

function query(view: string, r: { key: string; since?: string; until?: string }): string {
  const q = new URLSearchParams({ view, range: r.key });
  if (r.key === "custom" && r.since && r.until) {
    q.set("from", r.since);
    q.set("to", r.until);
  }
  return `/admin/sales?${q}`;
}

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; range?: string; from?: string; to?: string }>;
}) {
  await requireStaff();
  const q = await searchParams;
  const view: View = VIEWS.find((v) => v.key === q.view)?.key ?? "overview";
  const range = salesRange(q);
  const here = query(view, range);

  return (
    <>
      <PageHeader
        eyebrow={`Sales · ${longDate(range.since)}${range.days > 1 ? ` – ${longDate(range.until)}` : ""}`}
        title="Sales"
        description={VIEWS.find((v) => v.key === view)?.blurb}
        actions={
          <Link
            href={here}
            prefetch={false}
            className="text-[0.66rem] font-medium uppercase tracking-[0.18em] text-[color:var(--color-charcoal-soft)] hover:text-[color:var(--color-charcoal)]"
          >
            ↻ Refresh
          </Link>
        }
      />

      <RangeBar view={view} range={range} />

      <nav aria-label="Sales views" className="mb-6 flex gap-1 overflow-x-auto border-b border-[color:var(--color-rule)] [scrollbar-width:none]">
        {VIEWS.map((v) => (
          <Link
            key={v.key}
            href={query(v.key, range)}
            aria-current={v.key === view ? "page" : undefined}
            className={cn(
              "-mb-px shrink-0 border-b-2 px-3.5 py-2.5 text-[0.66rem] font-medium uppercase tracking-[0.16em] transition-colors",
              v.key === view
                ? "border-[color:var(--color-verdant)] text-[color:var(--color-charcoal)]"
                : "border-transparent text-[color:var(--color-charcoal-soft)] hover:text-[color:var(--color-charcoal)]"
            )}
          >
            {v.label}
          </Link>
        ))}
      </nav>

      {view === "overview" && <OverviewView range={range} back={here} />}
      {view === "ads" && <AdsView range={range} />}
      {view === "creatives" && <CreativesView range={range} />}
      {view === "products" && <ProductsView range={range} />}
      {view === "customers" && <CustomersView range={range} />}
      {view === "discounts" && <DiscountsView range={range} />}
      {view === "stock" && <StockView range={range} />}
      {view === "orders" && <OrdersView range={range} />}
    </>
  );
}

/** The CRM's presets, and a custom from–to range (a plain form, no script). */
function RangeBar({ view, range }: { view: string; range: SalesRange }) {
  const today = istToday();
  const field =
    "border border-[color:var(--color-rule)] bg-[color:var(--color-white)] px-2.5 py-1.5 text-[0.78rem] tabular-nums focus:border-[color:var(--color-charcoal)] focus:outline-none";
  return (
    <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3">
      <nav aria-label="Period" className="flex flex-wrap gap-1">
        {PRESETS.map((p) => (
          <Link
            key={p.key}
            href={query(view, { key: p.key })}
            aria-current={p.key === range.key ? "true" : undefined}
            className={cn(
              "border px-3 py-1.5 text-[0.62rem] font-medium uppercase tracking-[0.16em] transition-colors",
              p.key === range.key
                ? "border-[color:var(--color-verdant)] bg-[color:var(--color-verdant)] text-[color:var(--color-ivory)]"
                : "border-[color:var(--color-rule)] bg-[color:var(--color-white)] hover:border-[color:var(--color-charcoal)]/40"
            )}
          >
            {p.label}
          </Link>
        ))}
      </nav>
      <form action="/admin/sales" className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="view" value={view} />
        <input type="hidden" name="range" value="custom" />
        <label className="sr-only" htmlFor="from">From</label>
        <input id="from" name="from" type="date" max={today} defaultValue={range.since} className={field} />
        <span className="text-[0.8rem] text-[color:var(--color-charcoal-soft)]">→</span>
        <label className="sr-only" htmlFor="to">To</label>
        <input id="to" name="to" type="date" max={today} defaultValue={range.until} className={field} />
        <button
          type="submit"
          className={cn(
            "border px-3 py-1.5 text-[0.62rem] font-medium uppercase tracking-[0.16em]",
            range.key === "custom"
              ? "border-[color:var(--color-verdant)] bg-[color:var(--color-verdant)] text-[color:var(--color-ivory)]"
              : "border-[color:var(--color-charcoal)]/30 bg-[color:var(--color-white)] hover:border-[color:var(--color-charcoal)]"
          )}
        >
          Custom range
        </button>
      </form>
    </div>
  );
}
