"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  archiveCsv,
  byDate,
  monthLabel,
  type ArchiveEntry,
  type FilingReport,
} from "@/lib/admin/invoice-archive/types";
import { formatINR } from "@/lib/admin/quotes/calc";
import { zip, type ZipFile } from "@/lib/zip";
import { cn } from "@/lib/utils";
import { btn } from "./ui";
import { IconDown, IconDownload, IconFolder } from "./icons";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

type Phase =
  | { kind: "idle" }
  | { kind: "filing"; filed: number; remaining: number }
  | { kind: "error"; message: string };

/**
 * Files anything new as soon as the folders page opens, a batch at a time,
 * and refreshes the folders as it goes. Quiet unless it is busy or something
 * needs the owner: an order whose invoice can't be issued, or a failure.
 */
export function FilingStatus() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [held, setHeld] = useState<FilingReport["held"]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [run, setRun] = useState(0);

  useEffect(() => {
    let alive = true;
    (async () => {
      let filed = 0;
      let waits = 0;
      for (let round = 0; round < 60 && alive; round++) {
        let r: FilingReport;
        try {
          const res = await fetch("/api/admin/invoice-archive/sync", { method: "POST", cache: "no-store" });
          if (res.status === 401) throw new Error("You are signed out. Reload the page and sign in again.");
          if (!res.ok) throw new Error(`The server answered ${res.status}.`);
          r = (await res.json()) as FilingReport;
        } catch (e) {
          if (alive) setPhase({ kind: "error", message: e instanceof Error ? e.message : String(e) });
          return;
        }
        if (!alive) return;
        if (r.busy) {
          // Another tab, or the nightly run, is filing: wait for it.
          if (++waits > 15) {
            setPhase({ kind: "error", message: "Another filing run is still going." });
            return;
          }
          await sleep(4000);
          continue;
        }
        filed += r.filed;
        setHeld(r.held);
        setErrors(r.errors);
        if (r.filed || r.updated) router.refresh();
        if (r.remaining > 0 && r.filed > 0) {
          setPhase({ kind: "filing", filed, remaining: r.remaining });
          continue;
        }
        setPhase({ kind: "idle" });
        return;
      }
    })();
    return () => {
      alive = false;
    };
  }, [run, router]);

  const retry = (
    <button
      type="button"
      className="underline underline-offset-4"
      onClick={() => {
        setPhase({ kind: "idle" });
        setRun((n) => n + 1);
      }}
    >
      Try again
    </button>
  );

  const problem = phase.kind === "error" ? phase.message : errors.length ? `${plural(errors.length, "invoice")} could not be filed.` : null;

  return (
    <div aria-live="polite" className="mb-5 space-y-2 text-[0.8rem] empty:hidden">
      {phase.kind === "filing" && (
        <p className="flex items-center gap-2 text-[color:var(--color-charcoal-soft)]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[color:var(--color-aerial)]" />
          Filing new invoices: {phase.remaining} to go. Keep this page open.
        </p>
      )}
      {problem && (
        <p className="text-[color:var(--color-clay-text)]">
          {problem} {retry}
        </p>
      )}
      {held.length > 0 && (
        <p className="text-[color:var(--color-clay-text)]">
          Not in the folders until their invoice is fixed:{" "}
          {held.slice(0, 8).map((h, i) => (
            <span key={h.href}>
              {i > 0 && ", "}
              <Link href={h.href} className="underline underline-offset-4" title={h.reason}>
                {h.label}
              </Link>
            </span>
          ))}
          {held.length > 8 && ` and ${held.length - 8} more`}
        </p>
      )}
    </div>
  );
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/**
 * The month for the CA: one ZIP of every PDF, plus a summary sheet of each
 * invoice's GST, put together in the browser from the filed copies.
 */
function MonthZip({ month, entries }: { month: string; entries: ArchiveEntry[] }) {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const label = monthLabel(month).replace(/\s+/g, "-");

  async function download() {
    setError(null);
    setProgress(0);
    const list = [...entries].sort(byDate);
    const files: (ZipFile | undefined)[] = new Array(list.length);
    let next = 0;
    let done = 0;
    // An object, so the workers' writes are seen after they finish.
    const stop: { reason: string | null } = { reason: null };
    const worker = async () => {
      while (next < list.length && !stop.reason) {
        const i = next++;
        const e = list[i];
        try {
          const res = await fetch(`/api/admin/invoice-archive/pdf?id=${encodeURIComponent(e.id)}`, { cache: "no-store" });
          if (!res.ok) throw new Error(res.status === 401 ? "signed out" : `error ${res.status}`);
          files[i] = { name: `${e.filename}.pdf`, data: new Uint8Array(await res.arrayBuffer()), date: new Date(e.filedAt) };
          setProgress(++done);
        } catch (err) {
          stop.reason = `Invoice ${e.number} could not be fetched (${err instanceof Error ? err.message : String(err)}).`;
        }
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    if (stop.reason) {
      // Never hand over a month with a gap in it.
      setError(`${stop.reason} Nothing was downloaded; try again.`);
      setProgress(null);
      return;
    }
    // Two buyers can share a name; a ZIP can't hold two files of one name.
    const seen = new Map<string, number>();
    const named = (files as ZipFile[]).map((f) => {
      const n = (seen.get(f.name) ?? 0) + 1;
      seen.set(f.name, n);
      return n === 1 ? f : { ...f, name: f.name.replace(/\.pdf$/, `-${n}.pdf`) };
    });
    // A BOM, so Excel reads the sheet as UTF-8 and buyers' names come out right.
    const csv = new TextEncoder().encode("﻿" + archiveCsv(entries));
    save(
      new Blob([zip([...named, { name: `Summary-${label}.csv`, data: csv }])], { type: "application/zip" }),
      `Quint-Home-Invoices-${label}.zip`
    );
    setProgress(null);
  }

  return (
    <div className="flex flex-col items-end">
      <button
        type="button"
        onClick={download}
        disabled={progress !== null || entries.length === 0}
        className={cn(btn.secondary, "whitespace-nowrap px-3 sm:px-5")}
        title={`Every invoice PDF for ${monthLabel(month)} in one ZIP`}
      >
        <IconDownload />{" "}
        {progress !== null ? (
          `${progress} of ${entries.length}…`
        ) : (
          <>
            <span className="sm:hidden">ZIP</span>
            <span className="hidden sm:inline">Download ZIP</span>
          </>
        )}
      </button>
      {error && <p className="mt-2 max-w-[40ch] text-right text-[0.74rem] text-[color:var(--color-clay-text)]">{error}</p>}
    </div>
  );
}

const DAY = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", timeZone: "Asia/Kolkata" });
const day = (iso: string) => DAY.format(new Date(`${iso}T12:00:00+05:30`));

/**
 * Every month with invoices, newest first: open one to see its invoices, or
 * download the whole month as a ZIP.
 */
export function MonthFolders({ months }: { months: { month: string; entries: ArchiveEntry[] }[] }) {
  const [open, setOpen] = useState<Set<string>>(() => new Set(months.slice(0, 1).map((m) => m.month)));
  const toggle = (month: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(month)) n.delete(month);
      else n.add(month);
      return n;
    });

  return (
    <div className="divide-y divide-[color:var(--color-rule)] border border-[color:var(--color-rule)] bg-[color:var(--color-white)]">
      {months.map(({ month, entries }) => {
        const isOpen = open.has(month);
        const list = [...entries].sort(byDate);
        return (
          <section key={month}>
            <div className="flex items-center justify-between gap-4 px-4 py-4 sm:px-5">
              <button
                type="button"
                onClick={() => toggle(month)}
                aria-expanded={isOpen}
                aria-controls={`month-${month}`}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <span className="hidden h-9 w-9 shrink-0 items-center justify-center bg-[color:var(--color-stardust-soft)] text-[color:var(--color-verdant)] sm:flex">
                  <IconFolder />
                </span>
                <span className="min-w-0">
                  <span className="block whitespace-nowrap text-[1.05rem] leading-tight" style={{ fontFamily: "var(--font-serif)" }}>
                    {monthLabel(month)}
                  </span>
                  <span className="block text-[0.76rem] text-[color:var(--color-charcoal-soft)]">{plural(entries.length, "invoice")}</span>
                </span>
                <IconDown className={cn("ml-1 shrink-0 text-[color:var(--color-charcoal-soft)] transition-transform", isOpen && "rotate-180")} />
              </button>
              <MonthZip month={month} entries={entries} />
            </div>

            {isOpen && (
              <ul id={`month-${month}`} className="border-t border-[color:var(--color-rule-soft)] pb-2">
                {list.map((e) => {
                  const note = /refund|cancel/i.test(e.status) ? e.status : null;
                  return (
                    <li
                      key={e.id}
                      className="grid grid-cols-[4.5rem_1fr_auto_auto] items-center gap-x-4 px-4 py-2.5 text-[0.84rem] hover:bg-[color:var(--color-ivory)] sm:grid-cols-[7rem_4.5rem_1fr_auto_auto] sm:px-5"
                    >
                      <span className="hidden font-medium tabular-nums sm:block">{e.number}</span>
                      <span className="text-[color:var(--color-charcoal-soft)] tabular-nums">{day(e.date)}</span>
                      <span className="min-w-0 truncate">
                        <span className="font-medium tabular-nums sm:hidden">{e.number} · </span>
                        {e.buyer}
                        {note && <span className="ml-2 text-[0.74rem] text-[color:var(--color-clay-text)]">{note}</span>}
                      </span>
                      <span className={cn("text-right tabular-nums", note === "Cancelled" && "line-through text-[color:var(--color-charcoal-soft)]")}>
                        {formatINR(e.total)}
                      </span>
                      <a
                        href={`/api/admin/invoice-archive/pdf?id=${e.id}`}
                        className={btn.quiet}
                        title={`Download invoice ${e.number}`}
                      >
                        <IconDownload /> <span className="sr-only">Download invoice {e.number}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
