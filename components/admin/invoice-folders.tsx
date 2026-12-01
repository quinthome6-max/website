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
import { zip, type ZipFile } from "@/lib/zip";
import { cn } from "@/lib/utils";
import { btn, Notice } from "./ui";
import { IconDownload } from "./icons";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

type Phase =
  | { kind: "checking" }
  | { kind: "filing"; filed: number; remaining: number }
  | { kind: "done"; filed: number; updated: number }
  | { kind: "error"; message: string };

/**
 * Files anything new as soon as the folders page opens, a batch at a time,
 * and refreshes the folders as it goes.
 */
export function FilingStatus() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>({ kind: "checking" });
  const [held, setHeld] = useState<FilingReport["held"]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [run, setRun] = useState(0);

  useEffect(() => {
    let alive = true;
    (async () => {
      let filed = 0;
      let updated = 0;
      let waits = 0;
      for (let round = 0; round < 60 && alive; round++) {
        let r: FilingReport;
        try {
          const res = await fetch("/api/admin/invoice-archive/sync", { method: "POST", cache: "no-store" });
          if (res.status === 401) throw new Error("You are signed out. Reload the page and sign in again.");
          if (!res.ok) throw new Error(`The server answered ${res.status}. Try again in a minute.`);
          r = (await res.json()) as FilingReport;
        } catch (e) {
          if (alive) setPhase({ kind: "error", message: e instanceof Error ? e.message : String(e) });
          return;
        }
        if (!alive) return;
        if (r.busy) {
          // Another tab, or the daily run, is filing: wait for it.
          if (++waits > 15) {
            setPhase({ kind: "error", message: "Another filing run is still going. Check again in a minute." });
            return;
          }
          await sleep(4000);
          continue;
        }
        filed += r.filed;
        updated += r.updated;
        setHeld(r.held);
        setErrors(r.errors);
        if (r.filed || r.updated) router.refresh();
        if (r.remaining > 0 && r.filed > 0) {
          setPhase({ kind: "filing", filed, remaining: r.remaining });
          continue;
        }
        setPhase({ kind: "done", filed, updated });
        return;
      }
    })();
    return () => {
      alive = false;
    };
  }, [run, router]);

  const again = (
    <button
      type="button"
      className={btn.quiet}
      onClick={() => {
        setPhase({ kind: "checking" });
        setRun((n) => n + 1);
      }}
    >
      Check again
    </button>
  );

  return (
    <div aria-live="polite">
      {phase.kind === "checking" && (
        <p className="mb-6 flex items-center gap-2 text-[0.8rem] text-[color:var(--color-charcoal-soft)]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[color:var(--color-aerial)]" />
          Checking for new invoices to file…
        </p>
      )}
      {phase.kind === "filing" && (
        <Notice title={`Filing invoices: ${phase.filed} done, ${phase.remaining} to go`}>
          Each one is saved as a PDF in its month. Keep this page open until it finishes.
        </Notice>
      )}
      {phase.kind === "done" && (
        <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.8rem] text-[color:var(--color-charcoal-soft)]">
          <span>
            {phase.filed
              ? `Filed ${plural(phase.filed, "new invoice")}. Every invoice is in its folder.`
              : "Every invoice is in its folder."}
          </span>
          {again}
        </div>
      )}
      {phase.kind === "error" && (
        <Notice title="Invoices could not be filed just now" tone="warn">
          <p>{phase.message}</p>
          <div className="mt-2">{again}</div>
        </Notice>
      )}
      {held.length > 0 && (
        <Notice title={`${plural(held.length, "website order")} can't be filed until fixed`} tone="warn">
          <p>The same checks keep these invoices out of the order email. Open one to see what needs fixing.</p>
          <ul className="mt-2 space-y-1">
            {held.slice(0, 12).map((h) => (
              <li key={h.href}>
                <Link href={h.href} className="font-medium text-[color:var(--color-charcoal)] underline underline-offset-4">
                  {h.label}
                </Link>{" "}
                · {h.reason}
              </li>
            ))}
            {held.length > 12 && <li>and {held.length - 12} more</li>}
          </ul>
        </Notice>
      )}
      {errors.length > 0 && phase.kind !== "error" && (
        <Notice title="Some invoices could not be filed" tone="warn">
          <ul className="space-y-1">
            {errors.slice(0, 8).map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
          <div className="mt-2">{again}</div>
        </Notice>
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

/** A BOM, so Excel reads the file as UTF-8 and buyers' names come out right. */
const csvBlob = (entries: ArchiveEntry[]) => new Blob(["﻿" + archiveCsv(entries)], { type: "text/csv;charset=utf-8" });

/**
 * The month for the CA: one ZIP of every PDF plus the summary sheet, put
 * together in the browser from the filed copies.
 */
export function MonthDownloads({
  month,
  entries,
  compact = false,
}: {
  month: string;
  entries: ArchiveEntry[];
  compact?: boolean;
}) {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const label = monthLabel(month).replace(/\s+/g, "-");

  async function downloadZip() {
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
    const csv = new Uint8Array(await csvBlob(entries).arrayBuffer());
    save(
      new Blob([zip([...named, { name: `Summary-${label}.csv`, data: csv }])], { type: "application/zip" }),
      `Quint-Home-Invoices-${label}.zip`
    );
    setProgress(null);
  }

  const busy = progress !== null;
  const zipLabel = busy ? `Preparing ${progress} of ${entries.length}…` : compact ? "ZIP" : "Download month (ZIP)";

  return (
    <div className={cn("flex flex-col", compact ? "items-end" : "items-start")}>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={downloadZip}
          disabled={busy || entries.length === 0}
          className={compact ? btn.quiet : btn.primary}
          title={`Every PDF for ${monthLabel(month)} and a summary sheet, in one ZIP`}
        >
          <IconDownload /> {zipLabel}
        </button>
        {!compact && (
          <button
            type="button"
            onClick={() => save(csvBlob(entries), `Quint-Home-Invoices-${label}.csv`)}
            disabled={entries.length === 0}
            className={btn.secondary}
          >
            <IconDownload /> Summary (CSV)
          </button>
        )}
      </div>
      {error && <p className="mt-2 max-w-[40ch] text-[0.74rem] text-[color:var(--color-clay-text)]">{error}</p>}
    </div>
  );
}
