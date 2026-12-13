import { cn } from "@/lib/utils";
import { BADGE, SHIELD } from "@/components/product/trust-strip";

/**
 * Three reassurances at the top of checkout, before a single field: how the
 * payment is taken, which ways to pay, and what happens if something goes
 * wrong. On 10–12 Dec 2026, 22 phone visitors reached checkout and none typed
 * anything; until now the payment methods appeared only under the Pay button,
 * at the very bottom of the form.
 *
 * Every line is something the site already promises elsewhere, so none of it
 * can drift from what actually happens:
 *   payment – PayU: cards, UPI, net banking, wallets (the note under Pay)
 *   EMI     – card EMI on PayU's page, shown for devices only, as on their
 *             product pages (add-to-bag.tsx)
 *   cover   – the 1-year device warranty, or the damage exchange (/shipping)
 */
export function CheckoutAssurance({
  device,
  className,
}: {
  /** The bag holds a diffuser: the warranty and EMI apply. */
  device: boolean;
  className?: string;
}) {
  const items = [
    { icon: SHIELD, title: "Secure payment", sub: "Through PayU" },
    {
      icon: CARD,
      title: "UPI & cards",
      sub: device ? "EMI on credit cards" : "Net banking, wallets",
    },
    device
      ? { icon: BADGE, title: "1-year warranty", sub: "Exchange if damaged" }
      : { icon: BADGE, title: "Easy exchange", sub: "If it arrives damaged" },
  ];

  return (
    <ul className={cn("grid grid-cols-3 gap-2", className)}>
      {items.map((it) => (
        <li key={it.title} className="flex flex-col items-center text-center">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="h-5 w-5 text-[color:var(--color-aerial-deep)]"
          >
            {it.icon}
          </svg>
          <span className="mt-1.5 text-[0.62rem] font-medium uppercase leading-[1.25] tracking-[0.08em] text-[color:var(--color-charcoal)]">
            {it.title}
          </span>
          <span className="mt-0.5 text-[0.66rem] leading-[1.3] text-[color:var(--color-charcoal-soft)]">
            {it.sub}
          </span>
        </li>
      ))}
    </ul>
  );
}

const CARD = (
  <>
    <rect x="2.8" y="5.5" width="18.4" height="13" rx="1.6" />
    <path d="M2.8 9.6h18.4M6.5 15h3.5" />
  </>
);
