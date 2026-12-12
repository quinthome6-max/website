"use client";

import { useEffect, useState } from "react";
import { deliveryEstimate } from "@/lib/delivery";

/**
 * "Order today, arrives …" under Add to bag: the same window checkout shows
 * before a PIN is typed (lib/delivery.ts, which follows /shipping). Worked out
 * on the customer's own clock after mount, so a cached page never shows a
 * stale date.
 */
export function ArrivalEstimate() {
  const [eta, setEta] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the date must come from the visitor's clock, after hydration
  useEffect(() => setEta(deliveryEstimate()), []);
  return (
    <p className="-mt-1 min-h-[1.4em] text-center text-[0.82rem] leading-[1.4] text-[color:var(--color-charcoal-soft)]">
      {eta && (
        <>
          Order today, arrives{" "}
          <span className="text-[color:var(--color-charcoal)]">{eta}</span>
        </>
      )}
    </p>
  );
}
