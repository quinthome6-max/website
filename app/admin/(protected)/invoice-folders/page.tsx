import Link from "next/link";
import { requireStaff } from "@/lib/admin/session";
import {
  archiveAvailable,
  archiveFilesAvailable,
  archiveIndexAvailable,
  archiveOnDisk,
  listAllMonths,
} from "@/lib/admin/invoice-archive/store";
import { supplierStreetLines } from "@/lib/admin/supplier";
import { counts, financialYearOf, monthLabel, type ArchiveEntry } from "@/lib/admin/invoice-archive/types";
import { formatINR } from "@/lib/admin/quotes/calc";
import { Box, Notice, PageHeader } from "@/components/admin/ui";
import { IconFolder } from "@/components/admin/icons";
import { FilingStatus, MonthDownloads } from "@/components/admin/invoice-folders";

export const dynamic = "force-dynamic";

/**
 * Every tax invoice, website and manual, filed as a PDF under its month and
 * grouped by financial year: the folder the CA gets each month.
 */
export default async function InvoiceFoldersPage() {
  await requireStaff();

  const header = (
    <PageHeader
      eyebrow="Invoice folders"
      title="Every invoice, filed by month"
      description="Website orders and manual invoices, each saved as a PDF in the month it is dated. Open a month to see its invoices, or download it as one ZIP for the CA: every PDF and a summary sheet."
    />
  );

  if (!archiveAvailable) {
    return (
      <>
        {header}
        <Notice title="Invoice folders are not set up on this deployment yet" tone="warn">
          {!archiveFilesAvailable && (
            <p>
              The PDFs need a Vercel Blob store. In Vercel, open this project, then Storage, Create, Blob. Choose
              Private access and connect it to this project (Production ticked); that adds BLOB_STORE_ID. Then redeploy.
            </p>
          )}
          {!archiveIndexAvailable && <p>The list of filed invoices needs the shop&rsquo;s Upstash Redis database, which this deployment cannot reach.</p>}
        </Notice>
        <SetupCheck />
      </>
    );
  }

  let months: { month: string; entries: ArchiveEntry[] }[];
  try {
    months = await listAllMonths();
  } catch (e) {
    return (
      <>
        {header}
        <Notice title="Could not read the invoice folders" tone="warn">
          {e instanceof Error ? e.message : String(e)}
        </Notice>
      </>
    );
  }

  const years = new Map<string, typeof months>();
  for (const m of months) {
    const fy = financialYearOf(m.month);
    years.set(fy, [...(years.get(fy) ?? []), m]);
  }

  return (
    <>
      {header}
      <FilingStatus />

      {months.length === 0 ? (
        <Box>
          <p className="py-6 text-center text-[0.9rem] text-[color:var(--color-charcoal-soft)]">
            Nothing filed yet. Invoices appear here once they are filed.
          </p>
        </Box>
      ) : (
        [...years].map(([fy, list]) => (
          <section key={fy} className="mb-10">
            <h2 className="mb-4 text-[0.62rem] font-semibold uppercase tracking-[0.26em] text-[color:var(--color-aerial-deep)]">
              Financial year {fy.replace("-", "–")}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {list.map(({ month, entries }) => (
                <FolderCard key={month} month={month} entries={entries} />
              ))}
            </div>
          </section>
        ))
      )}
      <SetupCheck />
    </>
  );
}

/**
 * What this deployment has of the settings the folders and the invoices need,
 * read on the server, so it can be checked here rather than in Vercel. Only
 * whether each is there, never a secret's value; the address is shown as it
 * prints, since it is printed on invoices anyway.
 */
function SetupCheck() {
  const street = supplierStreetLines();
  const local = "On this computer (a local build)";
  const checks: { label: string; ok: boolean; detail: string }[] = [
    {
      label: "Storage for the PDFs (Vercel Blob)",
      ok: archiveFilesAvailable,
      detail: archiveOnDisk
        ? local
        : archiveFilesAvailable
          ? "Connected"
          : "Missing. In Vercel: open the Blob store, Projects, Connect to Project, choose this project with Production ticked (that adds BLOB_STORE_ID), then redeploy.",
    },
    {
      label: "List of filed invoices (Upstash Redis)",
      ok: archiveIndexAvailable,
      detail: archiveOnDisk ? local : archiveIndexAvailable ? "Connected" : "Missing. The shop's Upstash Redis variables are not set.",
    },
    {
      label: "Nightly filing at 2 am (CRON_SECRET)",
      ok: Boolean(process.env.CRON_SECRET),
      detail: process.env.CRON_SECRET
        ? "Set"
        : "Missing. Add CRON_SECRET in Vercel (any long random text), then redeploy. Filing still runs whenever this page is open.",
    },
    {
      label: "Full address on B2B invoices (SUPPLIER_STREET)",
      ok: street.length > 0,
      detail: street.length
        ? street.join(" / ")
        : "Missing. B2B invoices show only the city. Add SUPPLIER_STREET in Vercel, then redeploy.",
    },
  ];
  return (
    <Box title="Setup check" className="mt-10">
      <ul className="divide-y divide-[color:var(--color-rule-soft)]">
        {checks.map((c) => (
          <li key={c.label} className="flex items-start gap-3 py-2.5 text-[0.82rem] first:pt-0 last:pb-0">
            <span
              aria-hidden
              className={c.ok ? "font-semibold text-[color:var(--color-verdant)]" : "font-semibold text-[color:var(--color-clay-text)]"}
            >
              {c.ok ? "✓" : "✕"}
            </span>
            <span>
              <span className="block font-medium">
                {c.label}
                <span className="sr-only">{c.ok ? ": OK" : ": missing"}</span>
              </span>
              <span className="block text-[0.76rem] text-[color:var(--color-charcoal-soft)]">{c.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </Box>
  );
}

function FolderCard({ month, entries }: { month: string; entries: ArchiveEntry[] }) {
  const live = entries.filter(counts);
  const website = entries.filter((e) => e.kind === "website").length;
  const manual = entries.length - website;
  const total = live.reduce((t, e) => t + e.total, 0);
  return (
    <div className="group relative flex flex-col border border-[color:var(--color-rule)] bg-[color:var(--color-white)] p-5 transition-[border-color,box-shadow] hover:border-[color:var(--color-charcoal)]/30 hover:shadow-[0_6px_24px_-12px_rgba(41,51,41,0.25)]">
      <div className="flex items-start justify-between gap-3">
        <span className="flex h-10 w-10 items-center justify-center bg-[color:var(--color-stardust-soft)] text-[color:var(--color-verdant)]">
          <IconFolder />
        </span>
        {/* Above the card's link, so it can be clicked on its own. */}
        <div className="relative z-10">
          <MonthDownloads month={month} entries={entries} compact />
        </div>
      </div>
      <h3 className="mt-4 font-sans text-[0.72rem] font-semibold uppercase leading-[1.65] tracking-[0.2em]">
        <Link href={`/admin/invoice-folders/${month}`} className="after:absolute after:inset-0 group-hover:text-[color:var(--color-clay-text)]">
          {monthLabel(month)}
        </Link>
      </h3>
      <p className="mt-1 text-[0.78rem] text-[color:var(--color-charcoal-soft)]">
        {entries.length} invoice{entries.length === 1 ? "" : "s"}
        {website > 0 && manual > 0 && ` · ${website} website, ${manual} manual`}
      </p>
      <p className="mt-3 tabular-nums" style={{ fontFamily: "var(--font-serif)", fontSize: "1.35rem", lineHeight: 1.15 }}>
        {formatINR(total, 0)}
      </p>
    </div>
  );
}
