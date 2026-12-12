"use client";

import { useState, useTransition } from "react";
import { requestRestockAlert } from "@/app/actions/restock";

/**
 * Under a sold-out Add to bag: leave an email or WhatsApp number to hear when
 * it's back, instead of a dead end. Requests are listed for staff at
 * /admin/subscribers; nothing is sent automatically (lib/restock/store.ts).
 */
export function RestockForm({ slug, variant = "" }: { slug: string; variant?: string }) {
  const [contact, setContact] = useState("");
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();

  if (result?.ok) {
    return (
      <p role="status" className="border-l-2 border-[color:var(--color-aerial)] bg-[color:var(--color-stardust-soft)] px-4 py-3 text-[0.85rem] leading-[1.6]">
        {result.message}
      </p>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => setResult(await requestRestockAlert(slug, variant, contact)));
      }}
      className="grid gap-2.5"
    >
      <label htmlFor={`restock-${slug}`} className="text-[0.85rem] leading-[1.5] text-[color:var(--color-charcoal)]">
        {variant ? `${variant} is sold out just now.` : "Sold out just now."} Leave your email or WhatsApp number and
        we&rsquo;ll tell you when it&rsquo;s back.
      </label>
      <div className="flex gap-2">
        <input
          id={`restock-${slug}`}
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          required
          maxLength={200}
          autoComplete="email"
          placeholder="Email or mobile number"
          className="min-w-0 flex-1 border border-[color:var(--color-rule)] bg-[color:var(--color-white)] px-3.5 py-3 text-[0.92rem] outline-none transition-colors placeholder:text-[color:var(--color-charcoal-soft)]/60 focus:border-[color:var(--color-charcoal)]"
        />
        <button
          type="submit"
          disabled={pending}
          className="shrink-0 bg-[color:var(--color-charcoal)] px-5 text-[0.68rem] uppercase tracking-[0.26em] text-[color:var(--color-ivory)] transition-colors hover:bg-[color:var(--color-clay-deep)] disabled:opacity-60"
        >
          {pending ? "Saving…" : "Notify me"}
        </button>
      </div>
      {result && !result.ok && (
        <p role="alert" className="text-[0.8rem] text-[color:var(--color-clay)]">
          {result.message}
        </p>
      )}
      <p className="text-[0.72rem] leading-[1.6] text-[color:var(--color-charcoal-soft)]">
        One message when it&rsquo;s back, nothing else.
      </p>
    </form>
  );
}
