import { requireStaff } from "@/lib/admin/session";
import { archiveAvailable, listAllMonths } from "@/lib/admin/invoice-archive/store";
import type { ArchiveEntry } from "@/lib/admin/invoice-archive/types";
import { Box, Notice, PageHeader } from "@/components/admin/ui";
import { FilingStatus, MonthFolders } from "@/components/admin/invoice-folders";

export const dynamic = "force-dynamic";

/**
 * Every tax invoice, website and manual, filed as a PDF under its month: open
 * a month to see its invoices, or download it as one ZIP for the CA.
 */
export default async function InvoiceFoldersPage() {
  await requireStaff();

  const header = (
    <PageHeader
      eyebrow="Invoices"
      title="Invoice folders"
      description="Every invoice, filed by month. Download a month as one ZIP to send to the CA."
    />
  );

  if (!archiveAvailable) {
    return (
      <>
        {header}
        <Notice title="Invoice folders are not connected on this deployment" tone="warn">
          The Vercel Blob store or the Upstash Redis database is missing from this project&rsquo;s settings.
        </Notice>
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

  return (
    <>
      {header}
      <FilingStatus />
      {months.length === 0 ? (
        <Box>
          <p className="py-6 text-center text-[0.9rem] text-[color:var(--color-charcoal-soft)]">
            No invoices filed yet. They appear here, by month, once they are filed.
          </p>
        </Box>
      ) : (
        <MonthFolders months={months} />
      )}
    </>
  );
}
