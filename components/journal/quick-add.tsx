"use client";

import { useState } from "react";
import { useCart } from "@/components/cart/cart-provider";
import { clarityEvent } from "@/lib/analytics/clarity";
import { cn } from "@/lib/utils";

/**
 * "+ Add to bag" on a journal or gift-guide card, for products with nothing
 * to choose. The bag drawer slides open on the add, as it does from a
 * product page. It sits above the card's link (z-10), so the tap adds
 * rather than navigating.
 */
export function QuickAdd({
  variantId,
  name,
  className,
}: {
  variantId: string;
  name: string;
  className?: string;
}) {
  const { add, pending } = useCart();
  const [clicked, setClicked] = useState(false);
  return (
    <button
      type="button"
      disabled={pending}
      aria-label={`Add ${name} to bag`}
      onClick={() => {
        setClicked(true);
        clarityEvent("shop_card_add");
        add(variantId, 1);
      }}
      className={cn(
        "relative z-10 border-[color:var(--color-charcoal)] text-[color:var(--color-charcoal)] transition-colors duration-300 hover:bg-[color:var(--color-charcoal)] hover:text-[color:var(--color-ivory)] disabled:opacity-50",
        className
      )}
    >
      {clicked && pending ? "Adding…" : "+ Add to bag"}
    </button>
  );
}
