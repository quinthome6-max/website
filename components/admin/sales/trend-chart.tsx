"use client";

import { useState } from "react";
import { count, money, moneyShort, shortDate } from "@/lib/admin/sales/format";

export interface Series {
  label: string;
  color: string;
  kind: "money" | "count";
  type: "bar" | "line";
}

/** A tidy top for an axis: 1, 2, 2.5 or 5 times a power of ten. */
function niceMax(v: number): number {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

/**
 * Day-by-day chart: bars for money, an optional line for a count (orders,
 * purchases) on its own right-hand scale, value axes, and a readout of every
 * series for the day under the pointer — what the CRM's Chart.js charts show,
 * drawn as plain SVG.
 */
export function TrendChart({ rows, series }: { rows: { date: string; values: number[] }[]; series: Series[] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (!rows.length) return null;

  const bars = series.map((s, i) => ({ s, i })).filter((x) => x.s.type === "bar");
  const lines = series.map((s, i) => ({ s, i })).filter((x) => x.s.type === "line");
  const leftMax = niceMax(Math.max(0, ...rows.flatMap((r) => bars.map((b) => r.values[b.i] ?? 0))));
  // Counts get whole-number steps (0, 2, 4, 6, 8), never 1.3 orders.
  const rightMax = Math.max(4, Math.ceil(Math.max(0, ...rows.flatMap((r) => lines.map((l) => r.values[l.i] ?? 0))) / 4) * 4);

  const W = 1000;
  const H = 240;
  const slot = W / rows.length;
  const gap = Math.min(6, slot * 0.25);
  const bw = Math.max(1, (slot - gap) / Math.max(1, bars.length));
  const y = (v: number, max: number) => H - (v / max) * H;
  const ticks = [1, 0.75, 0.5, 0.25, 0];
  // At most four dates under the chart (first, last and evenly between), so
  // they never run into each other on a phone.
  const labelAt = [...new Set(rows.length <= 4 ? rows.map((_, i) => i) : [0, 1, 2, 3].map((k) => Math.round((k * (rows.length - 1)) / 3)))];

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[0.72rem] text-[color:var(--color-charcoal-soft)]">
        {series.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-2">
            {s.type === "bar" ? (
              <span className="h-2.5 w-2.5" style={{ background: s.color }} />
            ) : (
              <span className="h-[2px] w-4" style={{ background: s.color }} />
            )}
            {s.label}
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        {/* Left axis: money */}
        <div className="relative w-12 shrink-0 text-right text-[0.62rem] tabular-nums text-[color:var(--color-charcoal-soft)]" style={{ height: 240 }}>
          {bars.length > 0 &&
            ticks.map((t) => (
              <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: `${(1 - t) * 100}%` }}>
                {moneyShort(leftMax * t)}
              </span>
            ))}
        </div>
        <div
          className="relative min-w-0 flex-1"
          onMouseLeave={() => setHover(null)}
          onMouseMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const i = Math.floor(((e.clientX - box.left) / box.width) * rows.length);
            setHover(Math.max(0, Math.min(rows.length - 1, i)));
          }}
        >
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block w-full" style={{ height: 240 }} role="img" aria-label="Day by day">
            {ticks.map((t) => (
              <line key={t} x1={0} x2={W} y1={H * (1 - t)} y2={H * (1 - t)} stroke={t === 0 ? "var(--color-charcoal)" : "var(--color-rule)"} strokeOpacity={t === 0 ? 0.3 : 1} strokeWidth={1} vectorEffect="non-scaling-stroke" />
            ))}
            {hover != null && <rect x={hover * slot} y={0} width={slot} height={H} fill="var(--color-stardust-soft)" />}
            {rows.map((r, i) =>
              bars.map((b, j) => {
                const v = r.values[b.i] ?? 0;
                return <rect key={`${r.date}-${b.i}`} x={i * slot + gap / 2 + j * bw} y={y(v, leftMax)} width={bw} height={H - y(v, leftMax)} fill={b.s.color} />;
              })
            )}
            {lines.map((l) => (
              <polyline
                key={l.s.label}
                fill="none"
                stroke={l.s.color}
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
                points={rows.map((r, i) => `${i * slot + slot / 2},${y(r.values[l.i] ?? 0, rightMax)}`).join(" ")}
              />
            ))}
          </svg>
          {hover != null && (
            <div
              className="pointer-events-none absolute top-2 z-10 min-w-[10rem] border border-[color:var(--color-rule)] bg-[color:var(--color-white)] px-3 py-2 text-[0.72rem] shadow-[0_8px_24px_-12px_rgba(41,51,41,0.35)]"
              style={hover / rows.length > 0.6 ? { right: `${(1 - hover / rows.length) * 100}%` } : { left: `${((hover + 1) / rows.length) * 100}%` }}
            >
              <p className="font-medium">{shortDate(rows[hover].date)}</p>
              {series.map((s, i) => (
                <p key={s.label} className="mt-0.5 flex items-center justify-between gap-4 tabular-nums">
                  <span className="inline-flex items-center gap-1.5 text-[color:var(--color-charcoal-soft)]">
                    <span className="h-2 w-2" style={{ background: s.color }} />
                    {s.label}
                  </span>
                  <span>{s.kind === "money" ? money(rows[hover].values[i] ?? 0) : count(rows[hover].values[i] ?? 0)}</span>
                </p>
              ))}
            </div>
          )}
        </div>
        {/* Right axis: counts */}
        {lines.length > 0 && (
          <div className="relative w-7 shrink-0 text-[0.62rem] tabular-nums text-[color:var(--color-charcoal-soft)]" style={{ height: 240 }}>
            {ticks.map((t) => (
              <span key={t} className="absolute left-0 -translate-y-1/2" style={{ top: `${(1 - t) * 100}%` }}>
                {Math.round(rightMax * t)}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="flex" style={{ paddingLeft: 56, paddingRight: lines.length ? 36 : 0 }}>
        <div className="relative mt-2 h-4 flex-1 text-[0.64rem] tabular-nums text-[color:var(--color-charcoal-soft)]">
          {labelAt.map((i, k) => (
            <span
              key={rows[i].date}
              className="absolute top-0 whitespace-nowrap"
              style={
                k === 0
                  ? { left: 0 }
                  : k === labelAt.length - 1
                    ? { right: 0 }
                    : { left: `${((i + 0.5) / rows.length) * 100}%`, transform: "translateX(-50%)" }
              }
            >
              {shortDate(rows[i].date)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
