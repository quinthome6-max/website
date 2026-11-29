// Product cards for "Shop" blocks (journal pieces, the gift guide), priced
// and stocked from Shopify like the range pages, with lib/data as fallback.
import type { ShopCard } from "@/components/journal/shop-block";
import { shopItem } from "@/lib/data/shop-items";
import {
  commerceFor,
  pricePair,
  sellableVariant,
  variantPricePair,
  type ShopifyCommerce,
} from "@/lib/shopify/commerce";

export function shopCards(slugs: string[], commerce: Record<string, ShopifyCommerce>): ShopCard[] {
  return slugs.flatMap((s) => {
    const item = shopItem(s);
    if (!item) return [];
    const { priceINR, listPriceINR, ...rest } = item;
    const live = commerceFor(item.name, commerce);
    // A card that adds to the bag prices the very variant it adds, so the
    // figure on the card is the figure in the bag.
    const variant = item.quickAdd ? sellableVariant(live) : undefined;
    return [
      {
        ...rest,
        ...(variant
          ? variantPricePair(variant, priceINR, listPriceINR)
          : pricePair(live, priceINR, listPriceINR)),
        soldOut: live ? !live.available : false,
        variantId: variant?.available ? variant.id : undefined,
      },
    ];
  });
}
