import Link from "next/link";
import { FadeUp } from "@/components/motion/fade-up";
import { Monogram } from "@/components/brand/logo";
import { productGuides } from "@/lib/data/product-guides";

/** "From the Journal": three guides at the foot of a product page. */
export function ProductGuides({ slug }: { slug: string }) {
  const guides = productGuides(slug);
  if (guides.length === 0) return null;
  return (
    <section className="border-t border-[color:var(--color-rule)] py-[var(--spacing-section)]">
      <div className="mx-auto max-w-[var(--container-page)] px-6 md:px-10">
        <FadeUp>
          <div className="mb-10 flex items-center gap-4 text-[0.6rem] uppercase tracking-[0.42em] text-[color:var(--color-charcoal-soft)]">
            <span className="h-px w-12 bg-[color:var(--color-rule)]" />
            <span>
              <Monogram className="mr-1.5 inline-block h-[0.9em] w-[0.9em] align-[-0.12em]" />
              From the Journal
            </span>
            <span className="h-px flex-1 bg-[color:var(--color-rule)]" />
          </div>
        </FadeUp>
        <ul className="grid gap-8 md:grid-cols-3 md:gap-10">
          {guides.map((g, i) => (
            <FadeUp key={g.href} as="li" delay={i * 0.06}>
                <Link href={g.href} className="group block border-t border-[color:var(--color-rule)] pt-6">
                  <p className="text-[0.6rem] uppercase tracking-[0.32em] text-[color:var(--color-charcoal-soft)]">
                    {g.eyebrow} · {g.readMinutes} min read
                  </p>
                  <p
                    className="mt-3 text-balance transition-colors duration-500 group-hover:text-[color:var(--color-clay)]"
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: "var(--text-xl)",
                      lineHeight: 1.18,
                      letterSpacing: "-0.01em",
                      fontWeight: 400,
                    }}
                  >
                    {g.label} <span aria-hidden="true">→</span>
                  </p>
                </Link>
            </FadeUp>
          ))}
        </ul>
      </div>
    </section>
  );
}
