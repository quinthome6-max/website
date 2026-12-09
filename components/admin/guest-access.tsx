"use client";

import { useState, useTransition } from "react";
import { makeGuestPassphrase, stopGuestAccess } from "@/app/actions/guest-access";
import { btn } from "@/components/admin/ui";

const SIGN_IN = "https://www.quinthome.in/admin/login";

const WHEN = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

/**
 * Staff only, on the abandoned-checkouts page: make a guest passphrase to
 * send a teammate, who then sees this page and nothing else; or turn guest
 * access off. The passphrase is shown once, here, and never stored.
 */
export function GuestAccessPanel({ on: initialOn, since: initialSince }: { on: boolean; since: string | null }) {
  const [on, setOn] = useState(initialOn);
  const [since, setSince] = useState(initialSince);
  const [passphrase, setPassphrase] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  const make = () =>
    start(async () => {
      setMessage(null);
      setCopied(false);
      const r = await makeGuestPassphrase();
      if (!r.ok) return setMessage(r.message);
      setPassphrase(r.passphrase ?? null);
      setOn(true);
      setSince(r.createdAt ? WHEN.format(new Date(r.createdAt)) : null);
    });

  const stop = () =>
    start(async () => {
      setMessage(null);
      const r = await stopGuestAccess();
      if (!r.ok) return setMessage(r.message);
      setPassphrase(null);
      setOn(false);
      setSince(null);
      setMessage("Guest access is off. Anyone signed in as a guest has been signed out.");
    });

  const copy = async () => {
    if (!passphrase) return;
    try {
      await navigator.clipboard.writeText(passphrase);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      aria-label="Team access"
      className="mt-6 rounded-lg border border-[color:var(--color-rule)] bg-[color:var(--color-white)] px-5 py-4 text-[0.82rem] leading-[1.6]"
    >
      {/* Always open, with the button in view: tucked into a collapsed bar,
          it went unnoticed (9 Dec 2026). */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 max-w-[40rem]">
          <p className="flex flex-wrap items-center gap-2.5 font-medium text-[color:var(--color-charcoal)]">
            Team access
            <span
              className={`rounded-full px-2.5 py-0.5 text-[0.6rem] font-normal uppercase tracking-[0.16em] ${
                on
                  ? "bg-[color:var(--color-verdant)] text-[color:var(--color-ivory)]"
                  : "border border-[color:var(--color-rule)] text-[color:var(--color-charcoal-soft)]"
              }`}
            >
              {on ? "On" : "Off"}
            </span>
          </p>
          <p className="mt-1 text-[color:var(--color-charcoal-soft)]">
            {on
              ? `Teammates sign in with the guest passphrase${since ? ` made ${since}` : ""} and see this page only.`
              : "Let a teammate see this page and nothing else: no sales, orders, invoices or settings."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <button type="button" onClick={make} disabled={pending} className={btn.primary}>
            {on ? "New passphrase" : "Add team member"}
          </button>
          {on && (
            <button type="button" onClick={stop} disabled={pending} className={btn.danger}>
              Turn off
            </button>
          )}
        </div>
      </div>

      {passphrase && (
        <div className="mt-4 max-w-[44rem] rounded-md border border-[color:var(--color-verdant)]/40 bg-[color:var(--color-stardust-soft)] p-4">
          <p className="text-[0.62rem] uppercase tracking-[0.2em] text-[color:var(--color-charcoal-soft)]">
            Send this to your teammate
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <code className="select-all rounded bg-[color:var(--color-white)] px-3 py-1.5 font-mono text-[1.15rem] tracking-[0.08em] text-[color:var(--color-charcoal)]">
              {passphrase}
            </code>
            <button type="button" onClick={copy} className={btn.secondary}>
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="mt-3 text-[color:var(--color-charcoal-soft)]">
            With the link <span className="text-[color:var(--color-charcoal)]">{SIGN_IN}</span>: they type it in the{" "}
            <b className="font-medium text-[color:var(--color-charcoal)]">Guest login</b> box at the bottom. Everyone on
            the team can use the same one. It is shown only now; if it&rsquo;s lost, make a new one.
          </p>
        </div>
      )}

      {on && !passphrase && (
        <p className="mt-3 text-[0.72rem] text-[color:var(--color-charcoal-soft)]">
          A new passphrase replaces the old one: it stops working, and anyone signed in with it is signed out.
        </p>
      )}

      {message && (
        <p role="status" className="mt-3 text-[0.78rem] text-[color:var(--color-charcoal)]">
          {message}
        </p>
      )}
    </section>
  );
}
