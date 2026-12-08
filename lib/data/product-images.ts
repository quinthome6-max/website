// JPEG copies of each product's main photo, in public/images/products/
// (one per product slug, plus "<slug>-<finish>" for each finish). They are
// what share previews, structured data, Google Shopping and AI assistants are
// pointed at first: WebP, which the gallery uses, isn't shown everywhere
// (some WhatsApp versions and AI chat tools skip it). Regenerate a file when
// a product's main photo changes, under a new name if the photo is replaced.

/**
 * Products whose main photo is one of their finishes, so the main JPEG is
 * that finish's. The Monolith opens on matte black (8 Dec 2026); before that
 * its main photo was the gold one, which monolith.jpg still holds.
 */
const MAIN_FINISH: Record<string, string> = { monolith: "black" };

export function productJpeg(slug: string, finish?: string): string {
  const f = finish ?? MAIN_FINISH[slug];
  return `/images/products/${f ? `${slug}-${f.toLowerCase()}` : slug}.jpg`;
}
