import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireStaff } from "@/lib/admin/session";
import { archiveAvailable, listMonth } from "@/lib/admin/invoice-archive/store";
import { byDate, counts, isMonth, monthLabel } from "@/lib/admin/invoice-archive/types";
import { formatINR } from "@/lib/admin/quotes/calc";
import { Box, btn, Figure, PageHeader } from "@/components/admin/ui";
import { IconDownload, IconEye } from "@/components/admin/icons";
import { MonthDownloads } from "@/components/admin/invoice-folders";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const DATE = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", timeZone: "Asia/Kolkata" });
const day = (iso: string) => DATE.format(new Date(`${iso}T12:00:00+05:30`));

/** One month's folder: its invoices, their GST, and the downloads for the CA. */
export default async function InvoiceMonthPage({ params }: { params: Promise<{ month: string }> }) {
  await requireStaff();
  const { month } = await params;
  if (!isMonth(month)) notFound();
  if (!archiveAvailable) redirect("/admin/invoice-folders");

  const entries = (await listMonth(month)).sort(byDate);
  const live = entries.filter(counts);
  const sum = (pick: (e: (typeof entries)[number]) => number) => live.reduce((t, e) => t + pick(e), 0);
  const website = entries.filter((e) => e.kind === "website").length;
  const cancelled = entries.length - live.length;

  return (
    <>
      <p className="mb-3">
        <Link href="/admin/invoice-folders" className={btn.quiet}>← All folders</Link>
      </p>
      <PageHeader
        eyebrow="Invoice folder"
        title={monthLabel(month)}
        description="Download the month as one ZIP to send to the CA: every invoice PDF, and a summary sheet with each invoice's GST."
        actions={<MonthDownloads month={month} entries={entries} />}
      />

      <div className="mb-6 grid gap-px border border-[color:var(--color-rule)] bg-[color:var(--color-rule)] sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-[color:var(--color-white)] p-5">
          <Figure
            label="Invoices"
            value={entries.length}
            hint={[`${website} website, ${entries.length - website} manual`, cancelled ? `${cancelled} cancelled` : ""].filter(Boolean).join(" · ")}
          />
        </div>
        <div className="bg-[color:var(--color-white)] p-5"><Figure label="Taxable value" value={formatINR(sum((e) => e.taxable), 0)} /></div>
        <div className="bg-[color:var(--color-white)] p-5"><Figure label="GST" value={formatINR(sum((e) => e.cgst + e.sgst + e.igst), 0)} hint="CGST + SGST + IGST" /></div>
        <div className="bg-[color:var(--color-white)] p-5"><Figure label="Invoiced" value={formatINR(sum((e) => e.total), 0)} hint="GST included, cancelled left out" /></div>
      </div>

      <Box padded={false}>
        {entries.length === 0 ? (
          <p className="px-5 py-12 text-center text-[0.9rem] text-[color:var(--color-charcoal-soft)]">Nothing filed for this month.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-[100%] min-w-[60rem] border-collapse text-[0.85rem]">
              <thead>
                <tr className="border-b border-[color:var(--color-rule)] text-left">
                  {["Invoice", "Date", "Buyer", "Place of supply", "Taxable", "GST", "Total", "Status", "PDF"].map((h, i) => (
                    <th
                      key={h}
                      className={cn(
                        "px-4 py-3 text-[0.58rem] font-medium uppercase tracking-[0.2em] text-[color:var(--color-charcoal-soft)]",
                        i >= 4 && i <= 6 && "text-right"
                      )}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => {
                  const off = !counts(e);
                  return (
                    <tr key={e.id} className={cn("border-b border-[color:var(--color-rule-soft)] hover:bg-[color:var(--color-ivory)]", off && "text-[color:var(--color-charcoal-soft)]")}>
                      <td className="px-4 py-3 tabular-nums">
                        <Link href={e.href} className={cn("font-medium underline-offset-4 hover:underline", off && "line-through")}>
                          {e.number}
                        </Link>
                        <span className="block text-[0.7rem] text-[color:var(--color-charcoal-soft)]">{e.kind === "website" ? "Website" : "Manual"}</span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-[color:var(--color-charcoal-soft)]">{day(e.date)}</td>
                      <td className="px-4 py-3">
                        <span className="block">{e.buyer}</span>
                        {e.gstin && <span className="block text-[0.74rem] text-[color:var(--color-charcoal-soft)]">GSTIN {e.gstin}</span>}
                      </td>
                      <td className="px-4 py-3 text-[color:var(--color-charcoal-soft)]">{e.placeOfSupply || "—"}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatINR(e.taxable)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatINR(e.cgst + e.sgst + e.igst)}</td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums">{formatINR(e.total)}</td>
                      <td className={cn("px-4 py-3 whitespace-nowrap", /refund|cancel/i.test(e.status) && "text-[color:var(--color-clay-text)]")}>{e.status}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="flex items-center gap-3">
                          <a href={`/api/admin/invoice-archive/pdf?id=${e.id}&inline=1`} target="_blank" rel="noopener" className={btn.quiet} title="Open the PDF">
                            <IconEye /> <span className="sr-only">Open</span>
                          </a>
                          <a href={`/api/admin/invoice-archive/pdf?id=${e.id}`} className={btn.quiet} title="Download the PDF">
                            <IconDownload /> <span className="sr-only">Download</span>
                          </a>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Box>
    </>
  );
}
