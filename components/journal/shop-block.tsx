import Image from "next/image";
import Link from "next/link";
import { PriceTag } from "@/components/product/price-tag";
import { cn } from "@/lib/utils";
import { QuickAdd } from "./quick-add";

export interface ShopCard {
  slug: string;
  name: string;
  image: string;
  kind: string;
  line: string;
  badge?: string;
  price: number;
  listPrice?: number;
  soldOut: boolean;
  /** See ShopItem.quickAdd. */
  quickAdd: boolean;
  /** Set when the card can put it straight in the bag. */
  variantId?: string;
}

const ACTION =
  "mt-2.5 flex h-9 w-full items-center justify-center border text-[0.6rem] uppercase tracking-[0.24em]";

/**
 * Products placed inside a journal piece, where the reader has just been told
 * why they suit: picture, what it is, the fact that matters, live price, and
 * a way to buy: "+ Add to bag" where there is nothing to choose, otherwise a
 * link to the product page. One card runs across the column; two or three sit
 * side by side.
 */
export function ShopBlock({ label, cards }: { label?: string; cards: ShopCard[] }) {
  if (!cards.length) return null;
  const single = cards.length === 1;
  return (
    <aside className="my-2 border border-[color:var(--color-rule)] bg-[color:var(--color-stardust-soft)] p-4 md:p-6">
      <p className="text-[0.6rem] uppercase tracking-[0.32em] text-[color:var(--color-charcoal-soft)]">
        {label ?? "Shop the guide"}
      </p>
      <ul
        className={cn(
          "mt-4 grid gap-4",
          !single && (cards.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3")
        )}
      >
        {cards.map((c) => (
          // The card is one link (stretched over it from the name), with the
          // add button lifted above it: a button can't sit inside an <a>.
          <li
            key={c.slug}
            className={cn(
              "group relative flex h-full gap-4 bg-[color:var(--color-white)] p-3 transition-shadow duration-500 hover:shadow-[0_10px_30px_-18px_rgba(58,53,50,0.45)]",
              single ? "items-center sm:p-4" : "sm:flex-col"
            )}
          >
            <div
              className={cn(
                "relative aspect-[4/5] shrink-0 overflow-hidden bg-[color:var(--color-aerial-soft)]",
                single ? "w-28 sm:w-36" : "w-24 sm:w-full"
              )}
            >
              <Image
                src={c.image}
                alt={c.name}
                fill
                sizes={single ? "144px" : "(min-width: 640px) 220px, 96px"}
                className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="text-[0.58rem] uppercase tracking-[0.24em] text-[color:var(--color-charcoal-soft)]">
                {c.kind}
              </p>
              <p
                className="mt-1 leading-tight"
                style={{ fontFamily: "var(--font-serif)", fontSize: "1.15rem", fontWeight: 400 }}
              >
                <Link href={`/range/${c.slug}`} className="after:absolute after:inset-0">
                  {c.name}
                </Link>
              </p>
              <p className="mt-1 text-[0.8rem] leading-[1.45] text-[color:var(--color-charcoal-soft)]">
                {c.line}
              </p>
              {/* Beside the text, never over the photo. */}
              {c.badge && (
                <span className="mt-2 w-fit whitespace-nowrap bg-[color:var(--color-clay)] px-1.5 py-0.5 text-[0.55rem] uppercase tracking-[0.14em] text-[color:var(--color-ivory)]">
                  {c.badge}
                </span>
              )}
              <div className="mt-auto pt-3">
                <PriceTag price={c.price} listPrice={c.listPrice} className="text-[0.95rem]" />
                {/* Every card ends in the same box, so a row lines up whether
                    or not its products can be added from here. */}
                {c.soldOut ? (
                  <span className={cn(ACTION, "border-[color:var(--color-rule)] text-[color:var(--color-charcoal-soft)]")}>
                    Sold out
                  </span>
                ) : c.variantId ? (
                  <QuickAdd variantId={c.variantId} name={c.name} className={ACTION} />
                ) : (
                  <span
                    className={cn(
                      ACTION,
                      "border-[color:var(--color-rule)] text-[color:var(--color-clay)] transition-colors duration-300 group-hover:border-[color:var(--color-clay)]"
                    )}
                  >
                    {c.quickAdd ? "Shop now →" : "Choose your oil →"}
                  </span>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </aside>
  );
}
