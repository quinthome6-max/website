import { notFound } from "next/navigation";
import { productJpeg } from "@/lib/data/product-images";
import { productJsonLd, breadcrumbJsonLd, jsonLdScript } from "@/lib/structured-data";
import { TrackView } from "@/components/analytics/track-view";
import { pixelId } from "@/lib/analytics/pixel";
import { priceOf, inr, OG_LOCALE } from "@/lib/seo";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { diffusers, getDiffuser } from "@/lib/data/diffusers";
import { oils, getOil } from "@/lib/data/oils";
import { candles, getCandle } from "@/lib/data/candles";
import { CandleProductPage } from "@/components/product/candle-page";
import { PriceTag } from "@/components/product/price-tag";
import { FadeUp } from "@/components/motion/fade-up";
import { CATEGORY_CRUMB } from "@/components/layout/breadcrumbs";
import { ProductGuides } from "@/components/product/product-guides";
import { DiffuserHero } from "@/components/product/diffuser-hero";
import { DiffuserCompare } from "@/components/sections/diffuser-compare";
import { OilHero } from "@/components/product/oil-hero";
import {
  commerceFor,
  getCommerceByName,
  getCommerceMap,
  sellableVariant,
  shopifyHandle,
  pricePair,
} from "@/lib/shopify/commerce";
import { ScentFinder } from "@/components/sections/scent-finder";
import { ReviewsSection } from "@/components/reviews/reviews-section";
import { FilmBand } from "@/components/product/film-player";
import { approvedReviews, summarize } from "@/lib/reviews/store";
import type { FragranceOil } from "@/lib/types";

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return [
    ...diffusers.map((d) => ({ slug: d.slug })),
    ...oils.map((o) => ({ slug: o.slug })),
    ...candles.map((c) => ({ slug: c.slug })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  // Titles and descriptions follow the SEO plan's templates (section 07,
  // ticket T13): the name, then what it is, under 60 characters before the
  // " · Quint Home" suffix; the live price in the description.
  const commerceMap = await getCommerceMap();
  const candle = getCandle(slug);
  if (candle) {
    const title = `${candle.name} Soy Candle, ${candle.notesLine}`;
    const description = `${candle.tagline.replace(/\.$/, "")}: ${candle.notesLine.toLowerCase()} in a ${candle.volumeML} ml hand-poured soy wax candle. Up to ${candle.burnHours} hours of burn. ${inr(priceOf(candle, commerceMap))}, shipped across India.`;
    return {
      title,
      description,
      alternates: { canonical: `/range/${slug}` },
      openGraph: {
        title: `${candle.name} — Quint Home Candle`,
        description,
        url: `/range/${slug}`,
        type: "website",
        locale: OG_LOCALE,
        images: [{ url: productJpeg(candle.slug), alt: `${candle.name}, soy wax candle by Quint Home` }],
      },
      twitter: {
        card: "summary_large_image",
        title: `${candle.name} — Quint Home Candle`,
        description,
        images: [productJpeg(candle.slug)],
      },
    };
  }

  const product = getDiffuser(slug) ?? getOil(slug);
  if (!product) return { title: "Not found" };
  const isOil = product.category === "oil";
  const kind = isOil ? "Fragrance Oil" : "Diffuser";

  /**
   * The name alone ("The Loom", "Blanc Ritual") carries no category signal,
   * so the title adds what the product is, in the words people search with.
   * Everything comes from the catalogue, so it can't drift from the page.
   */
  const price = inr(priceOf(product, commerceMap));
  let title: string;
  let description: string;
  if (product.category === "oil") {
    title =
      product.tier === "hotel-credential"
        ? `${product.name} Hotel Fragrance Oil, ${product.volumeML} ml`
        : `${product.name} Fragrance Oil for Diffusers, ${product.volumeML} ml`;
    description = `${product.tagline} ${product.volumeML} ml IFRA fragrance oil at 70–90% strength for waterless diffusers. ${price}.`;
  } else {
    // The figure the page itself shows ("Up to 540 sq ft"), not the raw spec
    // (538), so title and page agree. The Drift publishes none: it is the
    // car diffuser.
    const shown = product.coverageLabel.match(/([\d,]+)\s*sq ft/);
    const reach = product.coverageSqFt && shown ? `${shown[1]} sq ft` : null;
    title = reach
      ? `${product.name} Waterless Diffuser, ${reach}`
      : `${product.name} Waterless Car Diffuser`;
    description = reach
      ? `Waterless aroma diffuser for rooms up to ${reach}. Runs on pure fragrance oil, no water${
          product.bluetooth ? ", with app scheduling" : ""
        }.${product.includesOil ? " Free 50 ml oil included." : ""} ${price}.`
      : `Waterless car and bathroom diffuser in machined aluminium. Runs on pure fragrance oil, no water, and starts and stops with the car. ${price}.`;
  }

  // A product can carry its own search title and description where the
  // template undersells it (Search Console, 29 Oct 2026: the Monolith sat at
  // position 4.6 for 35 impressions and drew no clicks).
  if (product.seoTitle) title = product.seoTitle;
  if (product.seoDescription) description = product.seoDescription.replace("{price}", price);

  const ogTitle = `${product.name} — Quint Home ${kind}`;
  return {
    title,
    description,
    alternates: { canonical: `/range/${slug}` },
    openGraph: {
      title: ogTitle,
      description,
      url: `/range/${slug}`,
      type: "website",
      locale: OG_LOCALE,
      images: [{ url: productJpeg(product.slug), alt: `${product.name} by Quint Home` }],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description,
      images: [productJpeg(product.slug)],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const product = getDiffuser(slug);

  if (!product) {
    const candle = getCandle(slug);
    if (candle) return <CandleProductPage candle={candle} />;
    const oil = getOil(slug);
    if (!oil) notFound();
    return <OilProductPage oil={oil} />;
  }

  const commerce = await getCommerceByName(product.name);
  const commerceMap = await getCommerceMap();

  // Companion scents – surface the two hotel-credential oils first, and leave
  // out any that are sold out: the rail is there to sell, and a sold-out
  // bottle at the end of it is a dead end (Blanc Ritual, Dec 2026).
  const relatedOils = oils
    .filter((o) => commerceFor(o.name, commerceMap)?.available !== false)
    .sort((a, b) => (a.tier === "hotel-credential" ? -1 : 1))
    .slice(0, 4);

  // Priced through the same lookup the buy box uses, so the markup can never
  // advertise a figure the page does not show — which Google treats as spam.
  const price = priceOf(product, commerceMap);

  // Approved reviews only – pending ones never reach the page.
  const reviews = await approvedReviews(product.slug);
  const reviewSummary = summarize(reviews);

  return (
    <article id="top" className="bg-[color:var(--color-white)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(productJsonLd(product, commerce, price, reviews)),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            breadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "The Range", path: "/range" },
              { name: CATEGORY_CRUMB.diffuser.label, path: CATEGORY_CRUMB.diffuser.href },
              { name: product.name, path: `/range/${product.slug}` },
            ])
          ),
        }}
      />
      {/* §  PRODUCT  –  images left; overview, key features & technical specs on the right */}
      <TrackView
        id={pixelId(sellableVariant(commerce)?.id ?? product.slug)}
        name={product.name}
        value={price}
        category="Diffuser"
      />
      <DiffuserHero
        product={product}
        commerce={commerce}
        commerceMap={commerceMap}
        reviewSummary={reviewSummary}
      />

      {/* §  FILM  –  the landscape film, whole and as large as the screen allows */}
      {product.film && <FilmBand film={product.film} />}

      {/* §  REVIEWS  –  just above the comparison */}
      <ReviewsSection slug={product.slug} productName={product.name} reviews={reviews} />

      {/* §  COMPARE  –  this device against the rest of the range */}
      <DiffuserCompare highlightModel={product.model} />


      {/* ====================================================
          §  PAIRS WITH  –  companion oils
          ==================================================== */}
      <section className="py-[var(--spacing-section)]">
        <div className="mx-auto max-w-[var(--container-page)] px-6 md:px-10">
          <FadeUp>
            <div className="mb-12 flex flex-wrap items-end justify-between gap-6 border-b border-[color:var(--color-rule)] pb-6">
              <h2
                className="text-balance"
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "var(--text-3xl)",
                  lineHeight: 1.06,
                  letterSpacing: "-0.018em",
                  fontWeight: 400,
                }}
              >
                Pairs with{" "}
                <em className="text-[color:var(--color-aerial-deep)]">
                  the oils.
                </em>
              </h2>
              <Link
                href="/range/fragrance-oils"
                className="text-[0.72rem] uppercase tracking-[0.32em] underline-offset-4 hover:text-[color:var(--color-clay)] hover:underline"
              >
                All scents →
              </Link>
            </div>
          </FadeUp>

          <div className="grid gap-px overflow-hidden bg-[color:var(--color-rule)] sm:grid-cols-2 lg:grid-cols-4">
            {relatedOils.map((o, i) => (
              <FadeUp key={o.slug} delay={i * 0.05} className="contents">
                <Link
                  href={`/range/${o.slug}`}
                  className="group relative flex aspect-[4/5] flex-col justify-between overflow-hidden p-6 text-[color:var(--color-stardust)]"
                >
                  <Image
                    src={o.image}
                    alt={`${o.name} – bottle study`}
                    fill
                    sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                    className="absolute inset-0 object-cover transition-transform duration-[1800ms] ease-[var(--ease-quint)] group-hover:scale-[1.04]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(180deg, rgba(58,53,50,0.2) 0%, rgba(58,53,50,0.0) 38%, rgba(58,53,50,0.72) 100%)",
                    }}
                  />
                  <div className="relative flex items-start justify-end text-[0.58rem] uppercase tracking-[0.32em] opacity-90">
                    {o.tier === "hotel-credential" && (
                      <span className="rounded-full border border-current px-2 py-0.5 text-[0.5rem]">
                        Hotel Credential
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <h3
                      className="text-balance transition-transform duration-700 ease-[var(--ease-quint)] group-hover:-translate-y-1"
                      style={{
                        fontFamily: "var(--font-serif)",
                        fontSize: "var(--text-2xl)",
                        lineHeight: 1.04,
                        letterSpacing: "-0.018em",
                        color: "var(--color-stardust)",
                      }}
                    >
                      {o.name}
                    </h3>
                    <div className="mt-3 flex items-end justify-between text-[0.66rem] opacity-90">
                      <span className="uppercase tracking-[0.18em] text-[0.56rem]">
                        {o.notes.heart[0]}
                      </span>
                      <PriceTag
                        {...pricePair(commerceMap[shopifyHandle(o.name)], o.priceINR)}
                        priceClassName="tabular-nums"
                        listClassName="text-[0.9em]"
                      />
                    </div>
                  </div>
                </Link>
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* §  FROM THE JOURNAL  –  guides for this device */}
      <ProductGuides slug={product.slug} />
    </article>
  );
}

// ============================================================
//  Oil PDP – hero buy box + editorial sections
//  NOTE: feature copy below is placeholder ("random for now") – to be
//  replaced with final per-oil detail once supplied.
// ============================================================
async function OilProductPage({ oil }: { oil: FragranceOil }) {
  // Diffusers this oil pairs into – the buy box bundles them; this reinforces it.
  const pairDiffusers = diffusers.slice(0, 4);

  const commerce = await getCommerceByName(oil.name);
  const commerceMap = await getCommerceMap();
  const price = priceOf(oil, commerceMap);

  const reviews = await approvedReviews(oil.slug);

  return (
    <article id="top" className="bg-[color:var(--color-white)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(productJsonLd(oil, commerce, price, reviews)),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            breadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "The Range", path: "/range" },
              { name: CATEGORY_CRUMB.oil.label, path: CATEGORY_CRUMB.oil.href },
              { name: oil.name, path: `/range/${oil.slug}` },
            ])
          ),
        }}
      />

      {/* §  PRODUCT – gallery + buy box + bundle */}
      <TrackView
        id={pixelId(sellableVariant(commerce)?.id ?? oil.slug)}
        name={oil.name}
        value={price}
        category="Fragrance Oil"
      />
      <OilHero
        oil={oil}
        commerce={commerce}
        commerceMap={commerceMap}
        reviewSummary={summarize(reviews)}
      />

      {/* §  REVIEWS */}
      <ReviewsSection slug={oil.slug} productName={oil.name} reviews={reviews} />

      {/* §  FIND YOUR SCENT */}
      <ScentFinder />


      {/* §  PAIRS WITH – the diffusers (bundle in the buy box) */}
      <section className="py-[var(--spacing-section)]">
        <div className="mx-auto max-w-[var(--container-page)] px-6 md:px-10">
          <FadeUp>
            <div className="mb-12 flex flex-wrap items-end justify-between gap-6 border-b border-[color:var(--color-rule)] pb-6">
              <h2
                className="text-balance"
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "var(--text-3xl)",
                  lineHeight: 1.06,
                  letterSpacing: "-0.018em",
                  fontWeight: 400,
                }}
              >
                Goes in{" "}
                <em className="text-[color:var(--color-aerial-deep)]">
                  the diffusers.
                </em>
              </h2>
              <Link
                href="/range#diffusers"
                className="text-[0.72rem] uppercase tracking-[0.32em] underline-offset-4 hover:text-[color:var(--color-clay)] hover:underline"
              >
                All diffusers →
              </Link>
            </div>
          </FadeUp>

          <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {pairDiffusers.map((d, i) => (
              <FadeUp key={d.slug} delay={i * 0.05}>
                <Link href={`/range/${d.slug}`} className="group block">
                  <div className="relative aspect-[4/5] overflow-hidden bg-[color:var(--color-stardust-soft)]">
                    <Image
                      src={d.image}
                      alt={d.name}
                      fill
                      sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 100vw"
                      className="object-cover transition-transform duration-[1400ms] ease-[var(--ease-quint)] group-hover:scale-[1.05]"
                    />
                  </div>
                  <div className="mt-4 flex items-baseline justify-between gap-2 border-b border-[color:var(--color-rule)] pb-3">
                    <h3
                      className="transition-colors duration-300 group-hover:text-[color:var(--color-clay)]"
                      style={{
                        fontFamily: "var(--font-serif)",
                        fontSize: "var(--text-xl)",
                        lineHeight: 1.06,
                        letterSpacing: "-0.014em",
                        fontWeight: 400,
                      }}
                    >
                      {d.name}
                    </h3>
                    <PriceTag
                      {...pricePair(
                        commerceMap[shopifyHandle(d.name)],
                        d.priceINR,
                        d.listPriceINR
                      )}
                      className="shrink-0 text-[0.8rem]"
                      listClassName="text-[0.72rem]"
                    />
                  </div>
                  <p className="mt-2 text-[0.75rem] leading-[1.4] text-[color:var(--color-charcoal-soft)]">
                    {d.coverageLabel}
                  </p>
                </Link>
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* §  FROM THE JOURNAL  –  guides for this oil */}
      <ProductGuides slug={oil.slug} />
    </article>
  );
}
