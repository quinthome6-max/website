"use client";

import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { count, money, pct, times } from "@/lib/admin/sales/format";
import type { Creative } from "@/lib/admin/sales/meta";
import { Kpi } from "./parts";
import { Pill } from "./sort-table";

const PLACEMENTS = [
  ["MOBILE_FEED_STANDARD", "Feed"],
  ["INSTAGRAM_STANDARD", "Instagram"],
  ["INSTAGRAM_STORY", "Story"],
  ["INSTAGRAM_REELS", "Reels"],
  ["DESKTOP_FEED_STANDARD", "Desktop"],
] as const;

type Verdict = "win" | "lose" | "";
/** The CRM's rule: a winner returns 2× on real reach; one to review loses money. */
function verdict(c: Creative): Verdict {
  if (c.roas != null && c.roas >= 2 && c.impressions >= 1000) return "win";
  if ((c.roas != null && c.roas < 1 && c.spend >= 1000) || (c.purchases === 0 && c.spend >= 2000)) return "lose";
  return "";
}

const SORTS = [
  ["spend", "Spend"],
  ["roas", "ROAS"],
  ["revenue", "Revenue"],
  ["purchases", "Purchases"],
  ["hookRate", "Hook rate"],
  ["holdRate", "Hold rate"],
  ["linkCtr", "CTR"],
] as const;
type SortKey = (typeof SORTS)[number][0];

const select =
  "border border-[color:var(--color-rule)] bg-[color:var(--color-white)] px-2.5 py-2 text-[0.78rem] focus:border-[color:var(--color-charcoal)] focus:outline-none";

export function CreativeGallery({ creatives }: { creatives: Creative[] }) {
  const [q, setQ] = useState("");
  const [result, setResult] = useState<"all" | "win" | "lose">("all");
  const [status, setStatus] = useState<"all" | "active" | "paused">("all");
  const [kind, setKind] = useState<"all" | "video" | "image">("all");
  const [campaign, setCampaign] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("spend");
  const [preview, setPreview] = useState<{ id: string; name: string } | null>(null);

  const campaigns = useMemo(() => [...new Set(creatives.map((c) => c.campaign).filter(Boolean))].sort(), [creatives]);
  const tot = creatives.reduce((a, c) => ({ spend: a.spend + c.spend, revenue: a.revenue + c.revenue, purchases: a.purchases + c.purchases }), { spend: 0, revenue: 0, purchases: 0 });
  const hooks = creatives.filter((c) => c.hookRate != null);
  const avgHook = hooks.length ? hooks.reduce((a, c) => a + (c.hookRate ?? 0), 0) / hooks.length : null;
  const winners = creatives.filter((c) => verdict(c) === "win").length;
  const losers = creatives.filter((c) => verdict(c) === "lose").length;

  const term = q.trim().toLowerCase();
  const list = creatives
    .filter((c) => !term || [c.adName, c.campaign, c.adset].some((s) => s.toLowerCase().includes(term)))
    .filter((c) => status === "all" || (status === "active" ? c.status === "ACTIVE" : (c.status ?? "").includes("PAUSED")))
    .filter((c) => kind === "all" || (kind === "video") === c.isVideo)
    .filter((c) => campaign === "all" || c.campaign === campaign)
    .filter((c) => result === "all" || verdict(c) === result)
    .sort((a, b) => ((b[sortKey] as number | null) ?? -Infinity) - ((a[sortKey] as number | null) ?? -Infinity));

  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label="Revenue" value={money(tot.revenue)} sub={`${count(creatives.length)} ads`} tone="primary" />
        <Kpi label="Ad spend" value={money(tot.spend)} sub="across creatives" />
        <Kpi label="Blended ROAS" value={times(tot.spend > 0 ? tot.revenue / tot.spend : null)} sub={`${count(tot.purchases)} purchases`} tone="good" />
        <Kpi label="Avg hook rate" value={pct(avgHook)} sub="3-second views ÷ impressions" />
        <button type="button" onClick={() => setResult("win")} className="text-left">
          <Kpi label="Winners" value={count(winners)} sub="ROAS 2× or more ›" tone="good" />
        </button>
        <button type="button" onClick={() => setResult("lose")} className="text-left">
          <Kpi label="Need review" value={count(losers)} sub="losing money ›" tone={losers ? "bad" : undefined} />
        </button>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ad, campaign or ad set…" className={cn(select, "min-w-[14rem] flex-1")} />
        <select value={result} onChange={(e) => setResult(e.target.value as typeof result)} className={select} aria-label="Result">
          <option value="all">All results</option>
          <option value="win">Winners</option>
          <option value="lose">Need review</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={select} aria-label="Status">
          <option value="all">Any status</option>
          <option value="active">Active only</option>
          <option value="paused">Paused only</option>
        </select>
        <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={select} aria-label="Format">
          <option value="all">Any format</option>
          <option value="video">Video</option>
          <option value="image">Image</option>
        </select>
        <select value={campaign} onChange={(e) => setCampaign(e.target.value)} className={cn(select, "max-w-[16rem]")} aria-label="Campaign">
          <option value="all">All campaigns</option>
          {campaigns.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select value={sortKey} onChange={(e) => setSortKey(e.target.value as SortKey)} className={select} aria-label="Sort">
          {SORTS.map(([k, l]) => (
            <option key={k} value={k}>Sort: {l}</option>
          ))}
        </select>
        <span className="ml-auto text-[0.74rem] tabular-nums text-[color:var(--color-charcoal-soft)]">
          {list.length === creatives.length ? `${count(creatives.length)} ads` : `${count(list.length)} of ${count(creatives.length)}`}
        </span>
      </div>

      {list.length === 0 ? (
        <p className="border border-[color:var(--color-rule)] bg-[color:var(--color-white)] px-5 py-8 text-center text-[0.84rem] text-[color:var(--color-charcoal-soft)]">
          No creatives match these filters.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {list.map((c) => {
            const v = verdict(c);
            const st = (c.status ?? "").toUpperCase();
            return (
              <li
                key={c.adId}
                className={cn(
                  "flex flex-col border bg-[color:var(--color-white)]",
                  v === "win" ? "border-[color:var(--color-verdant)]/60" : v === "lose" ? "border-[color:var(--color-clay-text)]/50" : "border-[color:var(--color-rule)]"
                )}
              >
                <div className="relative aspect-[4/5] bg-[color:var(--color-stardust-soft)]">
                  {c.image ? (
                    // Meta's CDN, signed and short-lived: not worth routing through next/image.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.image} alt={c.adName} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-[0.7rem] uppercase tracking-[0.2em] text-[color:var(--color-charcoal-soft)]">
                      No picture
                    </span>
                  )}
                  <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5 [&>span]:bg-[color:var(--color-white)] [&>span]:shadow-[0_1px_2px_rgba(0,0,0,0.15)]">
                    {c.isVideo && <Pill tone="muted">▶ Video</Pill>}
                    {st && (
                      <Pill tone={st === "ACTIVE" ? "ok" : st.includes("PAUSED") ? "muted" : /DISAPPROV|ISSUES|REJECT/.test(st) ? "bad" : "info"}>
                        {st.replace(/_/g, " ").toLowerCase()}
                      </Pill>
                    )}
                  </div>
                  {v && (
                    <span
                      className={cn(
                        "absolute bottom-2.5 left-2.5 px-2 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-ivory)]",
                        v === "win" ? "bg-[color:var(--color-verdant)]" : "bg-[color:var(--color-clay-text)]"
                      )}
                    >
                      {v === "win" ? "Winner" : "Review"}
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <p className="line-clamp-2 text-[0.86rem] font-medium leading-snug" title={c.adName}>{c.adName}</p>
                  <p className="mt-0.5 truncate text-[0.7rem] text-[color:var(--color-charcoal-soft)]" title={`${c.campaign}${c.adset ? ` › ${c.adset}` : ""}`}>
                    {c.campaign}
                    {c.adset ? ` › ${c.adset}` : ""}
                  </p>
                  <dl className="mt-3.5 grid grid-cols-3 gap-x-3 gap-y-2.5 text-[0.8rem] tabular-nums">
                    <Stat label="ROAS" value={times(c.roas)} tone={c.roas == null ? undefined : c.roas >= 2 ? "good" : c.roas < 1 ? "bad" : undefined} />
                    <Stat label="Spend" value={money(c.spend)} />
                    <Stat label="Revenue" value={money(c.revenue)} />
                    <Stat label="Purchases" value={count(c.purchases)} />
                    <Stat label="Per purchase" value={money(c.costPerPurchase)} />
                    <Stat label="CTR" value={pct(c.linkCtr)} />
                    {c.isVideo && <Stat label="Hook" value={pct(c.hookRate)} />}
                    {c.isVideo && <Stat label="Hold" value={pct(c.holdRate)} />}
                    <Stat label="Add to cart" value={count(c.addToCart)} />
                  </dl>
                  <button
                    type="button"
                    onClick={() => setPreview({ id: c.adId, name: c.adName })}
                    className="mt-4 border border-[color:var(--color-charcoal)]/25 py-2 text-[0.62rem] font-medium uppercase tracking-[0.2em] transition-colors hover:border-[color:var(--color-charcoal)]"
                  >
                    See the ad
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {preview && <AdPreview ad={preview} onClose={() => setPreview(null)} />}
    </>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  return (
    <div className="min-w-0">
      <dt className="text-[0.54rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-charcoal-soft)]">{label}</dt>
      <dd
        className={cn(
          "mt-0.5 truncate",
          tone === "good" && "font-medium text-[color:var(--color-verdant)]",
          tone === "bad" && "text-[color:var(--color-clay-text)]"
        )}
      >
        {value}
      </dd>
    </div>
  );
}

/** The real ad, as Meta renders it in the chosen placement. */
function AdPreview({ ad, onClose }: { ad: { id: string; name: string }; onClose: () => void }) {
  const [format, setFormat] = useState<string>(PLACEMENTS[0][0]);
  const [state, setState] = useState<{ key: string; src?: string; error?: string } | null>(null);
  const key = `${ad.id}|${format}`;

  useEffect(() => {
    let live = true;
    fetch(`/api/admin/sales/ad-preview?ad=${encodeURIComponent(ad.id)}&format=${format}`)
      .then(async (r) => {
        const j = (await r.json().catch(() => ({}))) as { src?: string; error?: string };
        if (live) setState({ key, src: j.src, error: j.src ? undefined : j.error ?? "Preview unavailable" });
      })
      .catch(() => live && setState({ key, error: "Preview unavailable" }));
    return () => {
      live = false;
    };
  }, [ad.id, format, key]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const ready = state?.key === key ? state : null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={`Preview of ${ad.name}`}>
      <div className="flex max-h-full w-full max-w-[38rem] flex-col bg-[color:var(--color-white)]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-4 border-b border-[color:var(--color-rule)] px-5 py-3">
          <p className="truncate text-[0.86rem] font-medium">{ad.name}</p>
          <button type="button" onClick={onClose} className="text-[0.66rem] font-medium uppercase tracking-[0.18em] text-[color:var(--color-charcoal-soft)] hover:text-[color:var(--color-charcoal)]">
            Close
          </button>
        </div>
        <div className="flex gap-1 overflow-x-auto border-b border-[color:var(--color-rule)] px-3">
          {PLACEMENTS.map(([f, l]) => (
            <button
              key={f}
              type="button"
              onClick={() => setFormat(f)}
              className={cn(
                "-mb-px shrink-0 border-b-2 px-3 py-2.5 text-[0.64rem] font-medium uppercase tracking-[0.16em]",
                f === format ? "border-[color:var(--color-verdant)]" : "border-transparent text-[color:var(--color-charcoal-soft)]"
              )}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="flex min-h-[28rem] flex-1 items-start justify-center overflow-auto bg-[color:var(--color-stardust-soft)] p-4">
          {!ready ? (
            <p className="mt-20 text-[0.8rem] text-[color:var(--color-charcoal-soft)]">Loading the ad from Meta…</p>
          ) : ready.src ? (
            <iframe src={ready.src} title={`${ad.name} preview`} className="h-[42rem] w-full max-w-[33rem] border-0 bg-white" />
          ) : (
            <p className="mt-20 text-[0.8rem] text-[color:var(--color-charcoal-soft)]">{ready.error}</p>
          )}
        </div>
      </div>
    </div>
  );
}
