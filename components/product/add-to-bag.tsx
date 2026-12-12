"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { PriceTag } from "@/components/product/price-tag";
import { TrustStrip } from "@/components/product/trust-strip";
import { ArrivalEstimate } from "@/components/product/arrival-estimate";
import { RestockForm } from "@/components/product/restock-form";
import { useCart } from "@/components/cart/cart-provider";

interface Props {
  priceINR: number;
  /** Shopify compareAtPrice, or the code-level fallback. Struck through. */
  listPriceINR?: number;
  subscribeOffer?: boolean;
  /** Shopify variant id for the current selection – required to add to bag. */
  variantId?: string;
  /** Whether the selected variant is in stock. */
  available?: boolean;
  /** Buyer choices to carry on the cart line, e.g. the included oil. */
  attributes?: { key: string; value: string }[];
  /**
   * The ₹0 variant of the complimentary oil, added as its own line so stock
   * moves and the parcel has a provable contents list. Undefined on pages that
   * do not include an oil; null when the chosen scent has no gift variant set
   * up yet, which adds the diffuser alone rather than blocking the sale.
   */
  giftVariantId?: string | null;
  /** Devices show the 1-year warranty in the trust strip; others the exchange. */
  warranty?: boolean;
  /** What comes free with it, shown under the price, e.g. the included oil. */
  perk?: string;
  /** Rendered directly above the button, e.g. the included-oil picker bar. */
  beforeButton?: ReactNode;
  /**
   * Shown at the left of the price line in place of the word "Price", e.g. the
   * finish swatches, so the two share one line and what sits below them (the
   * included-oil bar, the button) moves up into view.
   */
  priceLead?: ReactNode;
  /**
   * Sold out: who to tell when it's back. The product's slug, and the finish
   * that is sold out where there is a choice (e.g. the gold Monolith).
   */
  notify?: { slug: string; variant?: string };
}

export function AddToBag({
  priceINR,
  listPriceINR,
  // Off until subscriptions are actually built. The chooser below is complete,
  // but `mode` never reaches add() — so picking "Subscribe & save" quoted 15%
  // off and then charged full price at the bag. Turn this back on in the same
  // change that makes the discount real.
  subscribeOffer = false,
  variantId,
  available = true,
  attributes,
  giftVariantId,
  warranty = false,
  perk,
  beforeButton,
  priceLead,
  notify,
}: Props) {
  const [mode, setMode] = useState<"one-time" | "subscribe">("one-time");
  const subscribePrice = Math.round(priceINR * 0.85);
  const { add, addWithGift, pending } = useCart();
  const soldOut = !available;

  return (
    // grid-cols-1 is minmax(0, 1fr): a plain grid sizes its column to the
    // widest unbreakable child (the oil bar's one-line scent name), which
    // pushed the whole buy box past a phone's screen.
    <div className="grid grid-cols-1 gap-5">
      {/* Plain price line – shown when there's no subscribe/one-time chooser
          (e.g. diffusers), otherwise the price lives inside the options below. */}
      {!subscribeOffer && (
        <div
          className={cn(
            "flex justify-between gap-3 border-b border-[color:var(--color-rule)] pb-5",
            priceLead ? "items-end" : "items-baseline"
          )}
        >
          {priceLead ?? (
            <span className="text-[0.62rem] uppercase tracking-[0.32em] text-[color:var(--color-charcoal-soft)]">
              Price
            </span>
          )}
          <PriceTag
            price={priceINR}
            listPrice={listPriceINR}
            badge
            className="justify-end gap-x-3"
            priceClassName="tabular-nums text-[color:var(--color-charcoal)]"
            priceStyle={{
              fontFamily: "var(--font-serif)",
              fontSize: "1.75rem",
              lineHeight: 1,
              letterSpacing: "-0.01em",
            }}
            listClassName="text-[0.95rem]"
          />
        </div>
      )}

      {/* Devices only: they are the items priced for it. PayU offers card EMI
          on its payment page; nothing is promised beyond that. */}
      {warranty && !soldOut && (
        <p className="-mt-2 text-right text-[0.78rem] leading-[1.4] text-[color:var(--color-charcoal-soft)]">
          EMI available on credit cards at checkout
        </p>
      )}

      {perk && (
        <p className="-mt-1 flex items-center gap-2.5 text-[0.86rem] leading-[1.4] text-[color:var(--color-charcoal)]">
          <span className="rounded-[4px] bg-[color:var(--color-clay)] px-2 py-0.5 text-[0.62rem] font-medium uppercase tracking-[0.12em] text-[color:var(--color-ivory)]">
            Free
          </span>
          {perk}
        </p>
      )}

      {subscribeOffer && (
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-[0.62rem] uppercase tracking-[0.32em] text-[color:var(--color-charcoal-soft)]">
            Purchase
          </legend>

          <label
            className={cn(
              "group flex cursor-pointer items-start gap-4 border p-5 transition-colors duration-300",
              mode === "one-time"
                ? "border-[color:var(--color-charcoal)] bg-[color:var(--color-stardust-soft)]"
                : "border-[color:var(--color-rule)] hover:border-[color:var(--color-aerial)]"
            )}
          >
            <input
              type="radio"
              name="purchase-mode"
              value="one-time"
              checked={mode === "one-time"}
              onChange={() => setMode("one-time")}
              className="mt-1 h-4 w-4 accent-[color:var(--color-clay)]"
            />
            <span className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
              <span>
                <span className="block text-[0.95rem]">One-time purchase</span>
                <span className="mt-1 block text-[0.78rem] text-[color:var(--color-charcoal-soft)]">
                  Ships from Mumbai · exchanges on damaged items
                </span>
              </span>
              <span className="text-[1rem] tabular-nums">
                {formatINR(priceINR)}
              </span>
            </span>
          </label>

          <label
            className={cn(
              "group flex cursor-pointer items-start gap-4 border p-5 transition-colors duration-300",
              mode === "subscribe"
                ? "border-[color:var(--color-charcoal)] bg-[color:var(--color-stardust-soft)]"
                : "border-[color:var(--color-rule)] hover:border-[color:var(--color-aerial)]"
            )}
          >
            <input
              type="radio"
              name="purchase-mode"
              value="subscribe"
              checked={mode === "subscribe"}
              onChange={() => setMode("subscribe")}
              className="mt-1 h-4 w-4 accent-[color:var(--color-clay)]"
            />
            <span className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
              <span>
                <span className="flex items-center gap-3 text-[0.95rem]">
                  Subscribe &amp; save
                  <span className="rounded-full bg-[color:var(--color-clay-text)] px-2 py-0.5 text-[0.58rem] uppercase tracking-[0.24em] text-[color:var(--color-ivory)]">
                    −15%
                  </span>
                </span>
                <span className="mt-1 block text-[0.78rem] text-[color:var(--color-charcoal-soft)]">
                  Oil refill every 90 days · cancel anytime
                </span>
              </span>
              <span className="flex flex-col items-end leading-none">
                <span className="text-[0.78rem] text-[color:var(--color-charcoal-soft)] line-through">
                  {formatINR(priceINR)}
                </span>
                <span className="mt-1 text-[1rem] tabular-nums">
                  {formatINR(subscribePrice)}
                </span>
              </span>
            </span>
          </label>
        </fieldset>
      )}

      {beforeButton}

      <button
        type="button"
        disabled={soldOut || !variantId || pending}
        onClick={() => {
          if (!variantId) return;
          // One mutation for both lines: a diffuser must never reach the bag
          // without the bottle it ships with.
          if (giftVariantId !== undefined) {
            addWithGift(variantId, giftVariantId, attributes);
          } else {
            add(variantId, 1, attributes);
          }
        }}
        className="group relative mt-2 inline-flex h-14 items-center justify-center gap-3 overflow-hidden bg-[color:var(--color-charcoal)] px-8 text-[0.75rem] uppercase tracking-[0.32em] text-[color:var(--color-ivory)] transition-colors duration-500 hover:bg-[color:var(--color-clay-deep)] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className="relative z-10">
          {soldOut ? "Sold out" : pending ? "Adding…" : "Add to bag"}
        </span>
        {!soldOut && (
          <span className="relative z-10 transition-transform duration-500 group-hover:translate-x-1">
            →
          </span>
        )}
      </button>

      {soldOut ? notify && <RestockForm slug={notify.slug} variant={notify.variant} /> : <ArrivalEstimate />}

      <TrustStrip priceINR={priceINR} warranty={warranty} />
    </div>
  );
}

function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
