// Journal guides linked from the foot of each product page, three each, with
// the link words written per product. Until 14 Dec 2026 product pages linked
// only to other products, so the buying guides Google shows most (the oils
// guide, the diffuser guide, how-to-use) got next to no links from the pages
// people shop on. The wording varies on purpose: the same guide is introduced
// differently from each page, as a person would.

import { journal } from "./journal";

interface GuideLink {
  slug: string;
  label: string;
}

const guides: Record<string, GuideLink[]> = {
  // Diffusers
  monolith: [
    { slug: "diffuser-for-large-room", label: "What size diffuser a large room needs" },
    { slug: "how-to-make-your-home-smell-like-a-luxury-hotel", label: "Bringing the hotel-lobby scent home" },
    { slug: "best-fragrance-oils-for-diffuser-india", label: "The best diffuser oils, room by room" },
  ],
  loom: [
    { slug: "diffuser-for-bedroom", label: "Choosing a diffuser for the bedroom" },
    { slug: "how-to-use-a-waterless-diffuser", label: "Setting up a waterless diffuser in four steps" },
    { slug: "best-aroma-diffuser-for-home-india", label: "Which diffuser suits which room and budget" },
  ],
  ember: [
    { slug: "diffuser-for-office", label: "Scenting an office cabin or reception" },
    { slug: "are-diffusers-safe-for-pets-and-babies", label: "Using a diffuser around pets and small children" },
    { slug: "best-fragrance-oils-for-diffuser-india", label: "Which oil to choose for each room" },
  ],
  pillar: [
    { slug: "best-aroma-diffuser-for-home-india", label: "Which diffuser to buy, by room and budget" },
    { slug: "how-to-make-your-home-smell-good", label: "How to make a home smell good, every day" },
    { slug: "best-fragrance-oils-for-diffuser-india", label: "How many oils to start with, and which" },
  ],
  pebble: [
    { slug: "best-diffuser-for-bathroom", label: "The best diffuser for a bathroom" },
    { slug: "waterless-diffuser-vs-reed-diffuser", label: "Reed diffuser or waterless: which to choose" },
    { slug: "how-to-make-your-home-smell-good", label: "Keeping the whole home smelling fresh" },
  ],
  drift: [
    { slug: "car-diffuser-vs-car-perfume", label: "Car diffuser or car perfume?" },
    { slug: "first-rain-smell-at-home", label: "The first-rain smell, at home and in the car" },
    { slug: "how-to-use-a-waterless-diffuser", label: "Filling and refilling a waterless diffuser" },
  ],

  // Fragrance oils
  "first-rain": [
    { slug: "first-rain-smell-at-home", label: "Bringing the smell of the first rain indoors" },
    { slug: "best-fragrance-oils-for-diffuser-india", label: "Fresh, clean oils for living rooms" },
    { slug: "how-to-make-your-house-smell-like-a-temple", label: "How to make your house smell like a temple" },
  ],
  shoreline: [
    { slug: "best-fragrance-oils-for-diffuser-india", label: "The fresh oils, and the rooms they suit" },
    { slug: "best-diffuser-for-bathroom", label: "Which scent suits a bathroom" },
    { slug: "car-diffuser-vs-car-perfume", label: "The scents that work best in a car" },
  ],
  "blanc-ritual": [
    { slug: "best-fragrance-oils-for-diffuser-india", label: "Choosing a diffuser oil for each room" },
    { slug: "fragrance-oil-vs-essential-oil", label: "Fragrance oil or essential oil?" },
    { slug: "how-to-make-your-home-smell-good", label: "How to make a home smell good" },
  ],
  "grand-lobby": [
    { slug: "how-to-make-your-home-smell-like-a-luxury-hotel", label: "How to make your home smell like a hotel lobby" },
    { slug: "best-fragrance-oils-for-diffuser-india", label: "Hotel-lobby oils for entrances and entertaining" },
    { slug: "diffuser-for-large-room", label: "Scenting a large living room or hall" },
  ],
  "the-arrival": [
    { slug: "how-to-make-your-home-smell-like-a-luxury-hotel", label: "What a hotel lobby knows about scent" },
    { slug: "diffuser-for-office", label: "Scent for a reception or waiting area" },
    { slug: "best-fragrance-oils-for-diffuser-india", label: "The best diffuser oils for every room" },
  ],
  "soft-hour": [
    { slug: "diffuser-for-bedroom", label: "Scenting the bedroom for the evening" },
    { slug: "best-fragrance-oils-for-diffuser-india", label: "Warm oils for bedrooms and evenings" },
    { slug: "how-to-use-a-waterless-diffuser", label: "Refilling and changing scents" },
  ],
  solitude: [
    { slug: "best-fragrance-oils-for-diffuser-india", label: "Green and woody oils for a study" },
    { slug: "diffuser-for-office", label: "Scenting cabins and meeting rooms" },
    { slug: "fragrance-oil-vs-essential-oil", label: "What goes into a diffuser oil" },
  ],
  terrain: [
    { slug: "best-fragrance-oils-for-diffuser-india", label: "Woody oils, and where they work best" },
    { slug: "how-to-make-your-house-smell-like-a-temple", label: "Making the house smell like a temple" },
    { slug: "fragrance-oil-vs-essential-oil", label: "Fragrance oils and essential oils, compared" },
  ],

  // Candles
  "the-palace": [
    { slug: "diffuser-for-bedroom", label: "The candle and diffuser for a bedroom" },
    { slug: "diffuser-vs-candle-vs-agarbatti", label: "Agarbatti, candle or diffuser?" },
    { slug: "anniversary-gifts-for-couples", label: "Anniversary gifts for couples" },
  ],
  "the-forest": [
    { slug: "corporate-gifts-india", label: "Corporate gifts by budget" },
    { slug: "housewarming-and-wedding-gifts-india", label: "Housewarming and wedding gifts" },
    { slug: "diffuser-vs-candle-vs-agarbatti", label: "How a candle compares with a diffuser" },
  ],
  "the-study": [
    { slug: "how-to-make-your-house-smell-like-a-temple", label: "A temple-like calm at home" },
    { slug: "housewarming-and-wedding-gifts-india", label: "Gifts that scent a new home" },
    { slug: "best-fragrance-oils-for-diffuser-india", label: "Would a candle suit you better than an oil?" },
  ],
};

export interface ProductGuide {
  href: string;
  label: string;
  eyebrow: string;
  readMinutes: number;
}

/** The guides for a product page; [] if it has none, or a slug has gone. */
export function productGuides(productSlug: string): ProductGuide[] {
  return (guides[productSlug] ?? []).flatMap((g) => {
    const post = journal.find((p) => p.slug === g.slug);
    return post ? [{ href: `/journal/${post.slug}`, label: g.label, eyebrow: post.eyebrow, readMinutes: post.readMinutes }] : [];
  });
}
