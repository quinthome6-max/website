import Link from "next/link";
import type { Metadata } from "next";
import { FadeUp } from "@/components/motion/fade-up";
import { SUPPLIER, supplierAddressLines, supplierStreetLines } from "@/lib/admin/supplier";

export const metadata: Metadata = {
  title: "Contact Us: WhatsApp, Email & Orders",
  description:
    "Questions about a diffuser, an oil or an order? Call or WhatsApp Quint Home on +91 98196 16668, or write to hello@quinthome.in. Based in Mumbai, shipping across India.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <article className="bg-[color:var(--color-white)]">
      {/* ====================================================
          § HERO
          ==================================================== */}
      <section className="border-b border-[color:var(--color-rule)] pt-10 md:pt-14">
        <div className="mx-auto max-w-[var(--container-page)] px-6 md:px-10">
          <div className="grid items-end gap-10 pb-12 md:grid-cols-12 md:gap-16">
            <FadeUp delay={0.05} className="md:col-span-7">
              <h1>
                <span className="block font-sans leading-[1.65] text-[0.62rem] uppercase tracking-[0.42em] text-[color:var(--color-charcoal-soft)]">
                  Contact Quint Home
                </span>
                <span className="sr-only">. </span>
                <span className="block mt-7 max-w-[18ch] text-balance" style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "var(--text-5xl)",
                  lineHeight: 0.96,
                  letterSpacing: "-0.024em",
                  fontWeight: 400,
                }}>
                  Get in touch{" "}
                  <em className="text-[color:var(--color-aerial-deep)]">
                    with us.
                  </em>
                </span>
              </h1>
            </FadeUp>

            <FadeUp delay={0.1} className="md:col-span-5">
              <p className="max-w-[40ch] text-[var(--text-base)] leading-[1.85] text-[color:var(--color-charcoal-soft)]">
                We reply to every message within 24 hours, usually faster.
              </p>
            </FadeUp>
          </div>
        </div>
      </section>

      {/* ====================================================
          § THREE CHANNELS
          ==================================================== */}
      <section className="py-[var(--spacing-section)]">
        <div className="mx-auto max-w-[var(--container-page)] px-6 md:px-10">
          <div className="grid gap-px overflow-hidden bg-[color:var(--color-rule)] md:grid-cols-3">
            <FadeUp className="contents">
              <a
                href="mailto:hello@quinthome.in"
                className="group flex flex-col justify-between gap-12 bg-[color:var(--color-white)] p-8 transition-colors duration-500 hover:bg-[color:var(--color-stardust-soft)] md:min-h-[360px]"
              >
                <p className="text-[0.62rem] uppercase tracking-[0.42em] text-[color:var(--color-charcoal-soft)]">
                  № 01 · Email
                </p>
                <div>
                  <p
                    className="transition-colors duration-500 group-hover:text-[color:var(--color-clay)]"
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: "var(--text-2xl)",
                      lineHeight: 1.1,
                      letterSpacing: "-0.014em",
                      fontWeight: 400,
                    }}
                  >
                    hello@quinthome.in
                  </p>
                  <p className="mt-7 text-[0.6rem] uppercase tracking-[0.32em] text-[color:var(--color-charcoal-soft)] transition-transform duration-500 group-hover:translate-x-1">
                    Write to us →
                  </p>
                </div>
              </a>
            </FadeUp>

            <FadeUp className="contents">
              <a
                href="https://wa.me/919819616668"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between gap-12 bg-[color:var(--color-white)] p-8 transition-colors duration-500 hover:bg-[color:var(--color-stardust-soft)] md:min-h-[360px]"
              >
                <p className="text-[0.62rem] uppercase tracking-[0.42em] text-[color:var(--color-charcoal-soft)]">
                  № 02 · Phone &amp; WhatsApp
                </p>
                <div>
                  <p
                    className="transition-colors duration-500 group-hover:text-[color:var(--color-clay)]"
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: "var(--text-2xl)",
                      lineHeight: 1.1,
                      letterSpacing: "-0.014em",
                      fontWeight: 400,
                    }}
                  >
                    {SUPPLIER.phone}
                  </p>
                  <p className="mt-3 max-w-[36ch] text-[0.92rem] leading-[1.65] text-[color:var(--color-charcoal-soft)]">
                    Call, or chat with us on WhatsApp.
                  </p>
                  <p className="mt-7 text-[0.6rem] uppercase tracking-[0.32em] text-[color:var(--color-charcoal-soft)] transition-transform duration-500 group-hover:translate-x-1">
                    Open WhatsApp →
                  </p>
                </div>
              </a>
            </FadeUp>

            <FadeUp className="contents">
              <Link
                href="/businesses"
                className="group flex flex-col justify-between gap-12 bg-[color:var(--color-white)] p-8 transition-colors duration-500 hover:bg-[color:var(--color-stardust-soft)] md:min-h-[360px]"
              >
                <p className="text-[0.62rem] uppercase tracking-[0.42em] text-[color:var(--color-charcoal-soft)]">
                  № 03 · For Businesses
                </p>
                <div>
                  <p
                    className="transition-colors duration-500 group-hover:text-[color:var(--color-clay)]"
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: "var(--text-2xl)",
                      lineHeight: 1.1,
                      letterSpacing: "-0.014em",
                      fontWeight: 400,
                    }}
                  >
                    Trade &amp; B2B
                  </p>
                  <p className="mt-3 max-w-[36ch] text-[0.92rem] leading-[1.65] text-[color:var(--color-charcoal-soft)]">
                    Commercial machines, bulk orders, and custom scent
                    development for hotels, restaurants, retail, and offices.
                  </p>
                  <p className="mt-7 text-[0.6rem] uppercase tracking-[0.32em] text-[color:var(--color-charcoal-soft)] transition-transform duration-500 group-hover:translate-x-1">
                    Trade enquiries →
                  </p>
                </div>
              </Link>
            </FadeUp>
          </div>

          {/* The business behind the shop, as on our invoices. */}
          <FadeUp>
            <dl className="mt-10 grid gap-6 border-t border-[color:var(--color-rule)] pt-8 text-[0.9rem] leading-[1.6] sm:grid-cols-2 md:grid-cols-4">
              <div>
                <dt className="text-[0.6rem] uppercase tracking-[0.32em] text-[color:var(--color-charcoal-soft)]">Business</dt>
                <dd className="mt-2">Quint Home is a brand of {SUPPLIER.legalName}</dd>
              </div>
              {/* The registered address, as the E-Commerce Rules ask; shown
                  in full since 1 Dec 2026 at the owner's choice. The street
                  lines come from SUPPLIER_STREET (see lib/admin/supplier.ts),
                  and without it this falls back to the city. */}
              <div>
                <dt className="text-[0.6rem] uppercase tracking-[0.32em] text-[color:var(--color-charcoal-soft)]">Registered address</dt>
                <dd className="mt-2">
                  <address className="not-italic">
                    {supplierAddressLines(SUPPLIER, supplierStreetLines()).map((line) => (
                      <span key={line} className="block">{line}</span>
                    ))}
                  </address>
                </dd>
              </div>
              <div>
                <dt className="text-[0.6rem] uppercase tracking-[0.32em] text-[color:var(--color-charcoal-soft)]">Phone</dt>
                <dd className="mt-2">
                  <a href={`tel:${SUPPLIER.phone.replace(/\s/g, "")}`} className="underline-offset-4 hover:underline">{SUPPLIER.phone}</a>
                </dd>
              </div>
              <div>
                <dt className="text-[0.6rem] uppercase tracking-[0.32em] text-[color:var(--color-charcoal-soft)]">GSTIN</dt>
                <dd className="mt-2 tabular-nums">{SUPPLIER.gstin}</dd>
              </div>
            </dl>
            <p className="mt-6 text-[0.86rem] text-[color:var(--color-charcoal-soft)]">
              Orders ship across India from Mumbai. Returns and exchanges: see{" "}
              <Link href="/shipping" className="underline underline-offset-4">Shipping &amp; Returns</Link>.
            </p>
          </FadeUp>
        </div>
      </section>

    </article>
  );
}
