// "Continue reading" at the foot of each article: two related pieces, picked
// by hand. Until 14 Dec 2026 every article showed the two newest, so all 24
// pointed at the same pair and older guides got almost no links from the rest
// of the site. Each article here is picked by at least one other, and the
// pages Google already shows most (the oils guide, the diffuser buying guide,
// how-to-use, the temple and smell-good guides) by three to five.
//
// A new article with no entry falls back to the newest pieces, so it still
// works; add it here, and pick it from one or two older ones, when it goes up.

import { journal, journalNewestFirst } from "./journal";
import type { JournalPost } from "@/lib/types";

const related: Record<string, [string, string]> = {
  "a-lake-palace-in-udaipur": ["the-architecture-of-scent", "what-is-a-waterless-diffuser"],
  "what-is-a-waterless-diffuser": ["how-to-use-a-waterless-diffuser", "best-aroma-diffuser-for-home-india"],
  "the-architecture-of-scent": ["best-fragrance-oils-for-diffuser-india", "a-lake-palace-in-udaipur"],
  "diwali-gifting-guide": ["corporate-gifts-india", "housewarming-and-wedding-gifts-india"],
  "how-to-make-your-home-smell-like-a-luxury-hotel": ["how-to-make-your-home-smell-good", "best-fragrance-oils-for-diffuser-india"],
  "diwali-scents-for-the-pooja-room-and-living-room": ["how-to-make-your-house-smell-like-a-temple", "diwali-gifting-guide"],
  "best-aroma-diffuser-for-home-india": ["diffuser-for-large-room", "how-to-use-a-waterless-diffuser"],
  "waterless-diffuser-vs-reed-diffuser": ["what-is-a-waterless-diffuser", "best-aroma-diffuser-for-home-india"],
  "fragrance-oil-vs-essential-oil": ["best-fragrance-oils-for-diffuser-india", "the-architecture-of-scent"],
  "how-to-use-a-waterless-diffuser": ["best-fragrance-oils-for-diffuser-india", "diffuser-for-bedroom"],
  "car-diffuser-vs-car-perfume": ["first-rain-smell-at-home", "how-to-use-a-waterless-diffuser"],
  "diffuser-for-large-room": ["diffuser-for-office", "best-aroma-diffuser-for-home-india"],
  "best-fragrance-oils-for-diffuser-india": ["fragrance-oil-vs-essential-oil", "first-rain-smell-at-home"],
  "diffuser-for-office": ["corporate-gifts-india", "diffuser-for-large-room"],
  "housewarming-and-wedding-gifts-india": ["anniversary-gifts-for-couples", "corporate-gifts-india"],
  "first-rain-smell-at-home": ["best-fragrance-oils-for-diffuser-india", "how-to-make-your-house-smell-like-a-temple"],
  "diffuser-for-bedroom": ["are-diffusers-safe-for-pets-and-babies", "best-fragrance-oils-for-diffuser-india"],
  "diffuser-vs-candle-vs-agarbatti": ["how-to-make-your-house-smell-like-a-temple", "how-to-make-your-home-smell-good"],
  "corporate-gifts-india": ["diffuser-for-office", "diwali-gifting-guide"],
  "are-diffusers-safe-for-pets-and-babies": ["how-to-make-your-home-smell-good", "diffuser-for-bedroom"],
  "how-to-make-your-home-smell-good": ["how-to-make-your-home-smell-like-a-luxury-hotel", "best-diffuser-for-bathroom"],
  "anniversary-gifts-for-couples": ["housewarming-and-wedding-gifts-india", "car-diffuser-vs-car-perfume"],
  "best-diffuser-for-bathroom": ["how-to-make-your-home-smell-good", "waterless-diffuser-vs-reed-diffuser"],
  "how-to-make-your-house-smell-like-a-temple": ["diffuser-vs-candle-vs-agarbatti", "diwali-scents-for-the-pooja-room-and-living-room"],
};

/** The two pieces to show under `slug`: its picks, topped up with the newest. */
export function continueReading(slug: string): JournalPost[] {
  const picked = (related[slug] ?? [])
    .filter((s) => s !== slug)
    .map((s) => journal.find((p) => p.slug === s))
    .filter((p): p is JournalPost => Boolean(p));
  const fill = journalNewestFirst().filter((p) => p.slug !== slug && !picked.includes(p));
  return [...picked, ...fill].slice(0, 2);
}
