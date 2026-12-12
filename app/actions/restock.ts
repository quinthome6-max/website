"use server";

import { headers } from "next/headers";
import { diffusers } from "@/lib/data/diffusers";
import { oils } from "@/lib/data/oils";
import { candles } from "@/lib/data/candles";
import { isPlausibleEmail } from "@/lib/checkout-contact";
import {
  addressKey,
  addRestockRequest,
  RateLimited,
  restockAvailable,
} from "@/lib/restock/store";

export interface RestockResult {
  ok: boolean;
  message: string;
}

const PRODUCT_NAMES = new Map(
  [...diffusers, ...oils, ...candles].map((p) => [p.slug, p.name] as const)
);

/**
 * "Notify me when it's back" on a sold-out product. Takes an email or an
 * Indian mobile number; the product is looked up from its slug, so a forged
 * request cannot put arbitrary text on the staff list. Never shows the
 * visitor the underlying error.
 */
export async function requestRestockAlert(
  slug: string,
  variant: string,
  contact: string
): Promise<RestockResult> {
  const product = PRODUCT_NAMES.get(slug);
  if (!product) return { ok: false, message: "Something went wrong. Please message us on WhatsApp." };

  const typed = contact.trim().slice(0, 200);
  const digits = typed.replace(/\D/g, "");
  const kind = isPlausibleEmail(typed)
    ? ("email" as const)
    : /^[\d\s+\-()]+$/.test(typed) && digits.length >= 10 && digits.length <= 13
      ? ("phone" as const)
      : null;
  if (!kind) return { ok: false, message: "Enter an email or a 10-digit mobile number." };

  if (!restockAvailable) {
    return { ok: false, message: "This isn't working just now. Please message us on WhatsApp." };
  }
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  try {
    await addRestockRequest(
      {
        slug,
        product,
        variant: variant.trim().slice(0, 60),
        contact: kind === "email" ? typed.toLowerCase() : typed,
        kind,
      },
      addressKey(ip)
    );
  } catch (e) {
    if (e instanceof RateLimited) {
      return { ok: false, message: "Too many requests from here just now. Please try again later." };
    }
    console.error("[restock] request failed", { error: e instanceof Error ? e.message : String(e) });
    return { ok: false, message: "That didn't go through. Please try again, or message us on WhatsApp." };
  }
  return {
    ok: true,
    message:
      kind === "email"
        ? "Done. We'll email you once, when it's back."
        : "Done. We'll message you once, when it's back.",
  };
}
