import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Pieces of the Sales page: a day-by-day bar chart drawn on the server (plain
 * SVG, no chart library, no JavaScript in the browser), a "vs before" change,
 * ranked bars and a funnel step.
 */

const DAY = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const dayLabel = (ymd: string) => DAY.format(new Date(`${ymd}T00:00:00Z`));

export function DailyBars({
  rows,
  series,
  format,
}: {
  rows: { date: string; values: number[] }[];
  series: { label: string; color: string }[];
  format: (n: number) => string;
}) {
  if (!rows.length) return null;
  const max = Math.max(1, ...rows.flatMap((r) => r.values));
  const H = 100;
  const slot = 10;
  const bw = (slot - 2) / series.length;
  const W = rows.length * slot;
  const ticks = rows.length <= 8 ? rows.map((r) => r.date) : [rows[0].date, rows[Math.floor(rows.length / 2)].date, rows[rows.length - 1].date];
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[0.72rem] text-[color:var(--color-charcoal-soft)]">
        {series.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
        <span className="ml-auto tabular-nums">Top of scale {format(max)}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block h-44 w-full" role="img" aria-label="Day by day">
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={0} x2={W} y1={H * f} y2={H * f} stroke="var(--color-rule)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        ))}
        <line x1={0} x2={W} y1={H} y2={H} stroke="var(--color-charcoal)" strokeOpacity={0.3} strokeWidth={1} vectorEffect="non-scaling-stroke" />
        {rows.map((r, i) =>
          r.values.map((v, j) => {
            const h = (v / max) * (H - 2);
            return (
              <rect key={`${r.date}-${j}`} x={i * slot + 1 + j * bw} y={H - h} width={bw} height={h} fill={series[j].color}>
                <title>{`${dayLabel(r.date)} · ${series[j].label}: ${format(v)}`}</title>
              </rect>
            );
          })
        )}
      </svg>
      <div className="mt-2 flex justify-between text-[0.68rem] tabular-nums text-[color:var(--color-charcoal-soft)]">
        {ticks.map((d) => (
          <span key={d}>{dayLabel(d)}</span>
        ))}
      </div>
    </div>
  );
}

/** "+12% vs previous 7 days", green when it moved the right way. */
export function Delta({
  now,
  before,
  lowerIsBetter = false,
  label,
}: {
  now: number | null;
  before: number | null;
  lowerIsBetter?: boolean;
  label: string;
}) {
  if (now == null || before == null) return null;
  if (before === 0) return <span className="text-[color:var(--color-charcoal-soft)]">{now === 0 ? "No change" : "New"} · {label}</span>;
  const pc = ((now - before) / Math.abs(before)) * 100;
  const good = lowerIsBetter ? pc < 0 : pc > 0;
  return (
    <span>
      <span
        className={cn(
          "font-medium tabular-nums",
          Math.abs(pc) < 0.5 ? "text-[color:var(--color-charcoal-soft)]" : good ? "text-[color:var(--color-verdant)]" : "text-[color:var(--color-clay-text)]"
        )}
      >
        {pc > 0 ? "+" : ""}
        {pc.toFixed(Math.abs(pc) < 10 ? 1 : 0)}%
      </span>{" "}
      <span className="text-[color:var(--color-charcoal-soft)]">{label}</span>
    </span>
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

/** One step of the ad funnel: its count, the rate from the step before, its cost. */
export function FunnelStep({
  label,
  count,
  rate,
  cost,
  last,
}: {
  label: string;
  count: string;
  rate?: string | null;
  cost?: string | null;
  last?: boolean;
}) {
  return (
    <div className={cn("relative min-w-0 flex-1 px-4 py-4", !last && "border-b border-[color:var(--color-rule)] md:border-b-0 md:border-r")}>
      <p className="text-[0.58rem] font-medium uppercase tracking-[0.22em] text-[color:var(--color-charcoal-soft)]">{label}</p>
      <p className="mt-1 tabular-nums" style={{ fontFamily: "var(--font-serif)", fontSize: "1.35rem", lineHeight: 1.15 }}>
        {count}
      </p>
      <p className="mt-1 text-[0.72rem] tabular-nums text-[color:var(--color-charcoal-soft)]">
        {rate ? <span className="font-medium text-[color:var(--color-charcoal)]">{rate}</span> : null}
        {rate && cost ? " · " : null}
        {cost}
      </p>
    </div>
  );
}

export const th = "px-4 py-2.5 text-left text-[0.58rem] font-semibold uppercase tracking-[0.2em] text-[color:var(--color-charcoal-soft)]";
export const td = "px-4 py-2.5 align-top tabular-nums";
