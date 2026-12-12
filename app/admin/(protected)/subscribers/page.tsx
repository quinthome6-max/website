import { requireStaff } from "@/lib/admin/session";
import {
  joinedThisWeek,
  listSubscribers,
  newsletterAvailable,
  sourceLabel,
  type Subscriber,
} from "@/lib/newsletter/store";
import { btn, Box, Figure, Notice, PageHeader } from "@/components/admin/ui";
import { listRestockRequests, restockAvailable, type RestockRequest } from "@/lib/restock/store";
import { SITE } from "@/lib/seo";
import { IconDownload } from "@/components/admin/icons";

export const dynamic = "force-dynamic";

const NOTICES: Record<string, string> = {
  unsubscribe: "Unsubscribed. They stay on the list, marked, and are left out of the export.",
  resubscribe: "Subscribed again.",
  delete: "Removed from the list.",
  "restock-cleared": "Cleared from the back-in-stock list.",
  invalid: "That action didn't make sense; nothing changed.",
  missing: "That address isn't on the list any more.",
  failed: "That didn't go through. Try again in a moment.",
};

const WHEN = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

/**
 * Newsletter subscribers: everyone who signed up on the site (footer, the
 * Diwali band on the homepage, the end of a journal piece), with where they
 * signed up. Staff only: the guest (marketing) sign-in sees abandoned
 * checkouts and nothing else (8 Dec 2026). Each signup is also in Shopify as
 * a customer who accepts marketing.
 */
export default async function SubscribersPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string }>;
}) {
  await requireStaff();
  const { done } = await searchParams;

  let subs: Subscriber[] | null = null;
  let problem: "config" | "error" | null = newsletterAvailable ? null : "config";
  if (!problem) {
    try {
      subs = await listSubscribers();
    } catch (e) {
      console.error("[newsletter] admin list failed", {
        error: e instanceof Error ? e.message : String(e),
      });
      problem = "error";
    }
  }

  let waiting: RestockRequest[] = [];
  if (restockAvailable) {
    try {
      waiting = await listRestockRequests();
    } catch (e) {
      console.error("[restock] admin list failed", { error: e instanceof Error ? e.message : String(e) });
    }
  }

  const active = subs?.filter((s) => s.status === "subscribed") ?? [];
  const thisWeek = subs ? joinedThisWeek(subs) : 0;
  const left = (subs?.length ?? 0) - active.length;

  return (
    <div>
      <PageHeader
        eyebrow="Email"
        title="Subscribers"
        description="Everyone who signed up for emails on the site, and where they signed up. The export holds subscribed addresses only, ready for Shopify Email or any mailing tool; every signup is also in Shopify as a customer who accepts marketing."
        actions={
          active.length ? (
            <a href="/api/admin/subscribers?format=csv" className={btn.primary}>
              <IconDownload className="h-4 w-4" /> Export CSV
            </a>
          ) : null
        }
      />

      {done && NOTICES[done] && <Notice title={NOTICES[done]} tone={done === "failed" ? "warn" : "ok"} />}

      {problem === "config" && (
        <Notice title="The subscriber list isn't connected." tone="warn">
          It uses the same Upstash Redis database as reviews and abandoned checkouts.
        </Notice>
      )}
      {problem === "error" && <Notice title="The subscriber list didn't answer. Try reloading." tone="warn" />}

      {waiting.length > 0 && <Waiting requests={waiting} />}

      {subs && (
        <>
          <div className="mb-8 flex flex-wrap gap-x-12 gap-y-5">
            <Figure label="Subscribed" value={active.length} />
            <Figure label="New this week" value={thisWeek} />
            <Figure label="Unsubscribed" value={left} />
          </div>

          <Box title={`All signups (${subs.length})`} padded={false}>
            {subs.length === 0 ? (
              <p className="px-5 py-6 text-[0.85rem] text-[color:var(--color-charcoal-soft)]">
                No one has signed up yet. Signups come from the footer, the Diwali section on the homepage and the
                end of each journal piece.
              </p>
            ) : (
              <ul>
                {subs.map((s) => (
                  <Row key={s.email} sub={s} />
                ))}
              </ul>
            )}
          </Box>
        </>
      )}
    </div>
  );
}

function Row({ sub: s }: { sub: Subscriber }) {
  const on = s.status === "subscribed";
  return (
    <li className="grid items-center gap-x-6 gap-y-2 border-b border-[color:var(--color-rule)] px-5 py-3.5 last:border-b-0 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_10rem_auto]">
      <a
        href={`mailto:${s.email}`}
        className={`min-w-0 truncate text-[0.88rem] underline-offset-4 hover:underline ${on ? "" : "text-[color:var(--color-charcoal-soft)] line-through"}`}
      >
        {s.email}
      </a>
      <span className="text-[0.78rem] text-[color:var(--color-charcoal-soft)]">{sourceLabel(s.source)}</span>
      <span className="text-[0.78rem] tabular-nums text-[color:var(--color-charcoal-soft)]">
        {WHEN.format(new Date(s.createdAt))}
      </span>
      <form action="/api/admin/subscribers" method="post" className="flex items-center gap-4 md:justify-end">
        <input type="hidden" name="email" value={s.email} />
        {on ? (
          <button name="action" value="unsubscribe" className={btn.quiet}>
            Unsubscribe
          </button>
        ) : (
          <button name="action" value="resubscribe" className={btn.quiet}>
            Resubscribe
          </button>
        )}
        <button name="action" value="delete" className={btn.danger}>
          Delete
        </button>
      </form>
    </li>
  );
}

/**
 * "Notify me when it's back" requests from sold-out product pages, grouped by
 * item. Nothing is sent automatically: once an item is restocked, message the
 * people under it (the links open WhatsApp or email with the words typed in),
 * then clear the group.
 */
function Waiting({ requests }: { requests: RestockRequest[] }) {
  const groups = new Map<string, RestockRequest[]>();
  for (const r of requests) {
    const key = `${r.slug}|${r.variant}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  return (
    <Box title={`Waiting for a restock (${requests.length})`} padded={false}>
      <p className="border-b border-[color:var(--color-rule)] px-5 py-3 text-[0.8rem] leading-[1.6] text-[color:var(--color-charcoal-soft)]">
        People who asked to hear when a sold-out item is back. When it is, message them with the links below, then
        clear the list for that item.
      </p>
      {[...groups.values()].map((rows) => {
        const first = rows[0];
        const name = first.variant ? `${first.product} (${first.variant})` : first.product;
        const words = `Hi, this is Quint Home. ${name} is back in stock: ${SITE}/range/${first.slug}`;
        return (
          <div key={`${first.slug}|${first.variant}`} className="border-b border-[color:var(--color-rule)] px-5 py-4 last:border-b-0">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <p className="text-[0.95rem] font-medium">
                {name} <span className="font-normal text-[color:var(--color-charcoal-soft)]">· {rows.length} waiting</span>
              </p>
              <form action="/api/admin/restock" method="post">
                <input type="hidden" name="ids" value={rows.map((r) => r.id).join(",")} />
                <button className={btn.quiet}>Clear this list</button>
              </form>
            </div>
            <ul className="mt-2 grid gap-1.5">
              {rows.map((r) => {
                const digits = r.contact.replace(/\D/g, "");
                const to = digits.length === 10 ? `91${digits}` : digits;
                const href =
                  r.kind === "email"
                    ? `mailto:${r.contact}?subject=${encodeURIComponent(`${name} is back`)}&body=${encodeURIComponent(words)}`
                    : `https://wa.me/${to}?text=${encodeURIComponent(words)}`;
                return (
                  <li key={r.id} className="flex flex-wrap items-baseline gap-x-4 text-[0.85rem]">
                    <a href={href} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
                      {r.contact}
                    </a>
                    <span className="text-[0.75rem] text-[color:var(--color-charcoal-soft)]">
                      {r.kind === "email" ? "Email" : "WhatsApp"} · {WHEN.format(new Date(r.createdAt))}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </Box>
  );
}
