"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { format, type Kind } from "@/lib/admin/sales/format";

export type Tone = "ok" | "warn" | "bad" | "info" | "muted";
export type Cell = string | number | null;

export interface Column {
  key: string;
  label: string;
  kind: Kind;
  /** Hover text on the header. */
  hint?: string;
  /** Colour a higher-is-better figure: green from `good`, red below `ok`. */
  tone?: { good: number; ok: number };
  /** Render the text as a pill, coloured by its value (lower-cased). */
  badge?: Record<string, Tone>;
  /** Another key on the row whose text is shown as a small tag after this cell. */
  tagKey?: string;
  strong?: boolean;
}

const PILL: Record<Tone, string> = {
  ok: "bg-[color:var(--color-verdant)]/12 text-[color:var(--color-verdant)]",
  warn: "bg-[color:var(--color-clay)]/12 text-[color:var(--color-clay-text)]",
  bad: "bg-[color:var(--color-clay-text)]/15 text-[color:var(--color-clay-text)]",
  info: "bg-[color:var(--color-aerial)]/20 text-[color:var(--color-aerial-deep)]",
  muted: "bg-[color:var(--color-stardust)] text-[color:var(--color-charcoal)]",
};

export function Pill({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center whitespace-nowrap px-1.5 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.14em]", PILL[tone])}>
      {children}
    </span>
  );
}

/**
 * A table whose columns sort on a click (again to reverse), like the CRM's
 * campaign table. Rows are plain data; an `href` on a row links its first cell.
 */
export function SortTable({
  columns,
  rows,
  initialSort,
  rank = false,
  empty = "Nothing in this period.",
  caption,
  compact = false,
}: {
  columns: Column[];
  rows: (Record<string, Cell> & { href?: string | null })[];
  initialSort?: { key: string; dir: "asc" | "desc" };
  rank?: boolean;
  empty?: string;
  caption?: string;
  /** For a narrow card with few columns: no minimum width to scroll past. */
  compact?: boolean;
}) {
  const [sort, setSort] = useState(initialSort ?? { key: columns[1]?.key ?? columns[0].key, dir: "desc" as const });
  const sorted = useMemo(() => {
    const out = rows.slice();
    out.sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      const c = typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv), "en-IN");
      return sort.dir === "asc" ? c : -c;
    });
    return out;
  }, [rows, sort]);

  if (!rows.length) return <p className="px-5 py-6 text-[0.82rem] text-[color:var(--color-charcoal-soft)]">{empty}</p>;

  const toneOf = (c: Column, v: Cell) => {
    if (!c.tone || typeof v !== "number") return "";
    return v >= c.tone.good ? "text-[color:var(--color-verdant)] font-medium" : v < c.tone.ok ? "text-[color:var(--color-clay-text)]" : "";
  };

  return (
    <div className="overflow-x-auto">
      {caption && <p className="px-4 pt-3 text-[0.7rem] text-[color:var(--color-charcoal-soft)]">{caption}</p>}
      <table className={cn("w-full text-[0.82rem]", !compact && "min-w-[40rem]")}>
        <thead className="border-b border-[color:var(--color-rule)]">
          <tr>
            {rank && <th className="w-8 px-4 py-2.5" />}
            {columns.map((c, i) => {
              const on = sort.key === c.key;
              const right = c.kind !== "text" && c.kind !== "date" && i > 0;
              return (
                <th key={c.key} title={c.hint} className={cn("px-4 py-2.5 font-normal", right ? "text-right" : "text-left")}>
                  <button
                    type="button"
                    onClick={() => setSort(on ? { key: c.key, dir: sort.dir === "desc" ? "asc" : "desc" } : { key: c.key, dir: c.kind === "text" ? "asc" : "desc" })}
                    className={cn(
                      "inline-flex items-center gap-1 text-[0.58rem] font-semibold uppercase tracking-[0.18em] transition-colors hover:text-[color:var(--color-charcoal)]",
                      on ? "text-[color:var(--color-charcoal)]" : "text-[color:var(--color-charcoal-soft)]"
                    )}
                  >
                    {c.label}
                    <span aria-hidden className={cn("text-[0.7rem]", !on && "opacity-0")}>{sort.dir === "desc" ? "▾" : "▴"}</span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r, ri) => (
            <tr key={ri} className="border-b border-[color:var(--color-rule)] last:border-0 hover:bg-[color:var(--color-stardust-soft)]/50">
              {rank && <td className="px-4 py-2.5 align-top text-[0.72rem] tabular-nums text-[color:var(--color-charcoal-soft)]">{ri + 1}</td>}
              {columns.map((c, i) => {
                const v = r[c.key];
                const right = c.kind !== "text" && c.kind !== "date" && i > 0;
                const text = format(c.kind, v);
                const tag = c.tagKey ? r[c.tagKey] : null;
                return (
                  <td key={c.key} className={cn("px-4 py-2.5 align-top tabular-nums", right && "text-right", c.strong && "font-medium", toneOf(c, v))}>
                    {c.badge && typeof v === "string" && v ? (
                      <Pill tone={c.badge[v.toLowerCase()] ?? "muted"}>{v}</Pill>
                    ) : i === 0 && r.href ? (
                      <a href={r.href} target="_blank" rel="noreferrer" className="underline decoration-[color:var(--color-rule)] underline-offset-4 hover:decoration-[color:var(--color-charcoal)]">
                        {text}
                      </a>
                    ) : (
                      text
                    )}
                    {tag ? <span className="ml-2 align-middle"><Pill tone="info">{String(tag)}</Pill></span> : null}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
