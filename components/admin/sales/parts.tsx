import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { count, money, pct } from "@/lib/admin/sales/format";

/**
 * Pieces of the Sales page, after the agency CRM's: KPI cards with their
 * change and previous figure, a stat strip, ranked bars, the ad funnel and
 * rows with a product picture. Plain components (no hooks), so the client
 * views can use them too.
 */

export type KpiTone = "primary" | "good" | "bad";

/** "↑ 31%" in green when it moved the right way, red when not. */
export function DeltaChip({
  now,
  before,
  lowerIsBetter = false,
  neutral = false,
}: {
  now: number | null | undefined;
  before: number | null | undefined;
  lowerIsBetter?: boolean;
  /** Spend: a change is neither good nor bad. */
  neutral?: boolean;
}) {
  if (now == null || before == null) return null;
  let text: string;
  let tone: "up" | "down" | "flat";
  if (before === 0) {
    text = now > 0 ? "new" : "—";
    tone = now > 0 && !neutral ? (lowerIsBetter ? "down" : "up") : "flat";
  } else {
    const chg = ((now - before) / Math.abs(before)) * 100;
    text = `${chg >= 0 ? "↑" : "↓"} ${Math.abs(chg).toFixed(Math.abs(chg) < 10 ? 1 : 0)}%`;
    const better = lowerIsBetter ? chg < 0 : chg > 0;
    tone = neutral || Math.abs(chg) < 0.5 ? "flat" : better ? "up" : "down";
  }
  return (
    <span
      className={cn(
        "shrink-0 px-1.5 py-0.5 text-[0.62rem] font-semibold tabular-nums",
        tone === "up" && "bg-[color:var(--color-verdant)]/12 text-[color:var(--color-verdant)]",
        tone === "down" && "bg-[color:var(--color-clay-text)]/12 text-[color:var(--color-clay-text)]",
        tone === "flat" && "bg-[color:var(--color-stardust)] text-[color:var(--color-charcoal-soft)]"
      )}
    >
      {text}
    </span>
  );
}

export function Kpi({
  label,
  value,
  sub,
  delta,
  tone,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  delta?: ReactNode;
  tone?: KpiTone;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col border border-[color:var(--color-rule)] bg-[color:var(--color-white)] px-4 py-3.5",
        tone === "primary" && "border-l-2 border-l-[color:var(--color-verdant)]",
        tone === "good" && "border-l-2 border-l-[color:var(--color-aerial)]",
        tone === "bad" && "border-l-2 border-l-[color:var(--color-clay-text)]"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[0.56rem] font-semibold uppercase leading-[1.5] tracking-[0.2em] text-[color:var(--color-charcoal-soft)]">{label}</span>
        {delta}
      </div>
      <p
        className={cn("mt-1.5 tabular-nums", tone === "bad" && "text-[color:var(--color-clay-text)]")}
        style={{ fontFamily: "var(--font-serif)", fontSize: "1.45rem", lineHeight: 1.15 }}
      >
        {value}
      </p>
      {sub != null && <p className="mt-1 text-[0.7rem] leading-[1.45] text-[color:var(--color-charcoal-soft)]">{sub}</p>}
    </div>
  );
}

export function KpiGrid({ children, cols = 6 }: { children: ReactNode; cols?: 4 | 6 }) {
  return (
    <div className={cn("mb-5 grid grid-cols-2 gap-3 md:grid-cols-3", cols === 6 ? "xl:grid-cols-6" : "xl:grid-cols-4")}>{children}</div>
  );
}

/** A row of small figures under the KPI cards (the CRM's "substrip"). */
export function StatStrip({ items }: { items: { label: string; value: ReactNode; tone?: "bad" | "good" }[] }) {
  return (
    <div className="mb-5 flex flex-wrap gap-x-8 gap-y-3 border border-[color:var(--color-rule)] bg-[color:var(--color-white)] px-5 py-3">
      {items.map((s) => (
        <div key={s.label} className="flex items-baseline gap-2.5">
          <span className="text-[0.62rem] uppercase tracking-[0.18em] text-[color:var(--color-charcoal-soft)]">{s.label}</span>
          <span
            className={cn(
              "text-[0.92rem] font-medium tabular-nums",
              s.tone === "bad" && "text-[color:var(--color-clay-text)]",
              s.tone === "good" && "text-[color:var(--color-verdant)]"
            )}
          >
            {s.value}
          </span>
        </div>
      ))}
    </div>
  );
}

/** A box with a title and an optional grey note beside it. */
export function Card({
  title,
  note,
  action,
  children,
  flush = false,
  className,
}: {
  title: string;
  note?: string;
  action?: ReactNode;
  children: ReactNode;
  flush?: boolean;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0 border border-[color:var(--color-rule)] bg-[color:var(--color-white)]", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-[color:var(--color-rule)] px-5 py-3">
        <h2 className="font-sans text-[0.66rem] font-semibold uppercase leading-[1.65] tracking-[0.2em]">
          {title}
          {note && <span className="ml-2 font-normal normal-case tracking-normal text-[color:var(--color-charcoal-soft)]">{note}</span>}
        </h2>
        {action}
      </div>
      <div className={flush ? "" : "p-5"}>{children}</div>
    </section>
  );
}

/** Ranked rows with a bar for each one's share of the largest. */
export function BarList({
  rows,
  empty = "Nothing in this period.",
}: {
  rows: { label: ReactNode; value: string; detail?: string; amount: number }[];
  empty?: string;
}) {
  if (!rows.length) return <p className="text-[0.82rem] text-[color:var(--color-charcoal-soft)]">{empty}</p>;
  const max = Math.max(1, ...rows.map((r) => r.amount));
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={i}>
          <div className="flex items-baseline justify-between gap-3 text-[0.82rem]">
            <span className="min-w-0 truncate">{r.label}</span>
            <span className="shrink-0 tabular-nums">
              {r.value}
              {r.detail && <span className="ml-2 text-[0.72rem] text-[color:var(--color-charcoal-soft)]">{r.detail}</span>}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 bg-[color:var(--color-stardust-soft)]">
            <div className="h-full bg-[color:var(--color-verdant)]" style={{ width: `${Math.max(2, (r.amount / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** A product picture, or a plain square when Shopify has none. */
export function Thumb({ src, alt, size = "sm" }: { src: string | null; alt: string; size?: "sm" | "lg" }) {
  return (
    <span className={cn("relative block shrink-0 overflow-hidden bg-[color:var(--color-stardust-soft)]", size === "lg" ? "h-16 w-16" : "h-10 w-10")}>
      {src && (
        // Shopify's CDN, already sized by the width parameter below.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`${src}${src.includes("?") ? "&" : "?"}width=${size === "lg" ? 160 : 100}`} alt={alt} loading="lazy" className="h-full w-full object-cover" />
      )}
    </span>
  );
}

/** A list row with a picture, a name and a line under it, and a figure on the right. */
export function ThumbRow({
  image,
  title,
  line,
  value,
  valueNote,
  danger,
}: {
  image: string | null;
  title: string;
  line: string;
  value: string;
  valueNote?: string;
  danger?: boolean;
}) {
  return (
    <li className="flex items-center gap-3 border-b border-[color:var(--color-rule)] py-2.5 last:border-0">
      <Thumb src={image} alt={title} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[0.84rem]">{title}</p>
        <p className="text-[0.72rem] text-[color:var(--color-charcoal-soft)]">{line}</p>
      </div>
      <div className="shrink-0 text-right">
        <p className={cn("text-[0.86rem] font-medium tabular-nums", danger && "text-[color:var(--color-clay-text)]")}>{value}</p>
        {valueNote && <p className="text-[0.68rem] text-[color:var(--color-charcoal-soft)]">{valueNote}</p>}
      </div>
    </li>
  );
}

const RATE_TONE = {
  ok: "border-[color:var(--color-verdant)] bg-[color:var(--color-verdant)]/8",
  warn: "border-[color:var(--color-clay)] bg-[color:var(--color-clay)]/8",
  bad: "border-[color:var(--color-clay-text)] bg-[color:var(--color-clay-text)]/10",
  na: "border-[color:var(--color-rule)]",
};
const rateTone = (v: number | null, good: number, ok: number) => (v == null ? "na" : v >= good ? "ok" : v >= ok ? "warn" : "bad");

/** One headline rate in the funnel card, coloured against the CRM's thresholds. */
export function RateChip({ label, value, hint, good, ok }: { label: string; value: number | null; hint: string; good: number; ok: number }) {
  return (
    <div className={cn("border-l-2 px-4 py-3", RATE_TONE[rateTone(value, good, ok)])}>
      <p className="tabular-nums" style={{ fontFamily: "var(--font-serif)", fontSize: "1.3rem", lineHeight: 1.15 }}>
        {pct(value)}
      </p>
      <p className="mt-0.5 text-[0.72rem] font-medium">{label}</p>
      <p className="text-[0.66rem] text-[color:var(--color-charcoal-soft)]">
        {hint} · good from {good}%
      </p>
    </div>
  );
}

/**
 * The funnel's steps as bars (square-root scaled, so the small late steps
 * stay visible), each with the share of the step before and its cost.
 */
export function FunnelBars({ steps }: { steps: { name: string; count: number; cost?: string | null; color: string }[] }) {
  const first = Math.max(1, steps[0]?.count ?? 0);
  return (
    <ol className="space-y-3.5">
      {steps.map((s, i) => {
        const prev = i > 0 ? steps[i - 1].count : null;
        const conv = prev ? (s.count / prev) * 100 : null;
        const w = Math.max(3, Math.round(Math.sqrt(Math.max(0, s.count) / first) * 100));
        return (
          <li key={s.name}>
            <div className="flex items-baseline justify-between gap-3 text-[0.82rem]">
              <span>{s.name}</span>
              <span className="font-medium tabular-nums">{count(s.count)}</span>
            </div>
            <div className="mt-1.5 h-2.5 bg-[color:var(--color-stardust-soft)]">
              <div className="h-full" style={{ width: `${w}%`, background: s.color }} />
            </div>
            <div className="mt-1 flex justify-between gap-3 text-[0.7rem] tabular-nums text-[color:var(--color-charcoal-soft)]">
              <span>{conv != null ? `${pct(conv)} of previous` : ""}</span>
              <span>{s.cost ?? ""}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** A small labelled figure in a grid (the CRM's "Efficiency" card). */
export function Mini({ label, value, tone }: { label: string; value: ReactNode; tone?: "good" | "bad" }) {
  return (
    <div className="border border-[color:var(--color-rule)] px-3.5 py-3">
      <p className="text-[0.56rem] font-semibold uppercase tracking-[0.18em] text-[color:var(--color-charcoal-soft)]">{label}</p>
      <p
        className={cn(
          "mt-1 text-[1rem] font-medium tabular-nums",
          tone === "good" && "text-[color:var(--color-verdant)]",
          tone === "bad" && "text-[color:var(--color-clay-text)]"
        )}
      >
        {value}
      </p>
    </div>
  );
}

export const prevMoney = (v: number | null | undefined) => (v == null ? undefined : `prev ${money(v)}`);
export const prevCount = (v: number | null | undefined) => (v == null ? undefined : `prev ${count(v)}`);
