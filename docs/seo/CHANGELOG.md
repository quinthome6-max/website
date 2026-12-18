# SEO log

Every SEO change to quinthome.in, and every Search Console finding, newest
first. Add an entry **every time** something is changed, submitted, or
decided, even when the decision is "no action". Commit hashes point to the
change in `quinthome6-max/website`.

**Entry format**

```
## YYYY-MM-DD — short title
- **What:** what changed or was found
- **Why:** the reason (link the audit issue # or plan ticket T#)
- **Where:** files / commit, or the Search Console report
- **Check:** how it was verified, and what to watch next
```

Audit = `marketing/seo/Quint-Home-SEO-Audit-Report.pdf` (issues #1–#40).
Plan = `marketing/seo/Quint-Home-SEO-Plan-of-Action.pdf` (tickets T1–T26).

---

## 2026-12-18 — The Drift marked sold out
- **What:** stock set to 0 in Shopify at the user's request. The page stays up with its price and a "tell me when it's back" form; Product markup says OutOfStock and the product feed out_of_stock.
- **Also:** three places never showed sold out for any diffuser and now do: the homepage diffuser cards, the compare table on product pages and /range, and the sticky bar on phones (it said "Add to bag"; it now says "Sold out" and leads to the form). The sold-out gold Monolith gets the same bar.
- **Where:** `components/sections/diffuser-showcase.tsx`, `components/sections/diffuser-compare.tsx`, `components/product/mobile-buy-bar.tsx`, `components/product/diffuser-hero.tsx`.
- **Check:** back in stock needs only a stock figure in Shopify; the site follows within about 5 minutes, the feed within about an hour.

## 2026-12-16 — Loom guide slides: sharper, twice the size
- **What:** the four slides looked soft. The files were 1122 px wide, less than a phone asks for when zoomed, and the site squeezed them to 25–38 KB. They are now 2244 × 2804: the product areas enlarged with the Mac's built-in AI upscaler, the lettering enlarged separately so it stays clean. Wording and layout unchanged.
- **Delivery:** guide slides (any file with "-guide-" in its name, so the Ember's too) are served at quality 90 instead of 75. 6–18 KB more per slide, loaded only when a slide is about to show; the first photo, which decides LCP, is unchanged.
- **Where:** `loom-guide-01-v2…04-v2.webp` replace the first four files (new names, because images are cached for a month), `lib/data/diffusers.ts`, `lib/data/image-alts.ts`, `lib/data/image-sizes.json`, `components/product/product-gallery.tsx`.

## 2026-12-16 — Loom gallery: four guide slides
- **What:** the Loom's gallery is now its first photo followed by four guide images from the client: specifications, design callouts, controls, six usage steps. Same set-up as the Ember (27 Nov): they take the place of the specs card, the later photos and the key-features sheet on the page only; Product markup and the feed keep the plain photos.
- **Checked against the product manual (THE LOOM.V1.pdf):**
  - Two labels were taken off the design slide: "Rotate (Base)" pointed at the base (the knob is what turns) and "Aroma Outlet" at the fabric (the scent leaves by the nozzle on top).
  - Net weight corrected from 660 g to 740 g and material from "PP + Fabric" to "PP + Fabric + Metal" in the product data, which llms-full.txt reads.
- **Where:** `public/images/diffusers/fabric-a974/loom-guide-01…04.webp` (84–115 KB), `lib/data/diffusers.ts`, alt text in `lib/data/image-alts.ts`, sitemap images and lastmod for /range/loom.
- **Check:** the manual describes Bluetooth and an app for the Loom; the site has said "no app" since the client's correction of 24 Oct. The client needs to say which is right. The manual also has the knob pressed for the level and turned for the timer, while several pages say it is turned for the level.

## 2026-12-14 — Internal links: related "Continue reading", guides on product pages, 10 links in article text
- **Found (crawl of all 57 sitemap pages, links in page content only, header and footer left out):**
  - "Continue reading" showed the two newest articles under every article, so all 24 pointed at the anniversary and bathroom pieces (26–27 linking pages each) and almost nowhere else.
  - Product pages linked to other products only, never to a guide.
  - best-fragrance-oils-for-diffuser-india, the page with the most impressions (1,163, position 11.6), had links from 3 pages. how-to-make-your-home-smell-good had 1, diffuser-for-office 2, diffuser-for-large-room 3.
- **What:**
  - "Continue reading" now shows two related articles picked by hand (`lib/data/journal-related.ts`). Every article is picked by at least one other. A new article without an entry falls back to the newest, so add it there when it goes up.
  - Every diffuser, oil and candle page ends with "From the Journal": three guides, with the link words written per product so the same guide is introduced differently from each page (`lib/data/product-guides.ts`, `components/product/product-guides.tsx`).
  - 10 links added inside articles, where the text already led there: the diffuser buying guide now links to /range/waterless-diffusers, the oils guide and the pets guide; how-to-use links to the oils guide; the hotel article to /range/hotel-fragrance-oils; large-room to diffuser-for-office; bedroom to the pets guide; car and Diwali gifting to /gifting; housewarming to /range/scented-candles. No facts changed.
- **Result (pages linking from content, before → after):** best-fragrance-oils 3 → 20 (18 different link wordings), how-to-make-your-home-smell-good 1 → 8, how-to-use 9 → 14, diffuser-for-office 2 → 6, large-room 3 → 7, bedroom 4 → 8, best-aroma-diffuser 11 → 14, temple 7 → 10. Anniversary and bathroom drop from 26–27 to 6–7, their fair share.
- **Why:** the user asked to act on a post citing Zyppy's study of 23 million internal links (more links and varied link words went with more clicks). Growth plan, "near-page-1 pages".
- **Check:** the 28 days to 10 January, against 107 clicks and 4,230 impressions. Watch best-fragrance-oils-for-diffuser-india and best-aroma-diffuser-for-home-india move from position 10–12 onto page 1.

## 2026-12-14 — Journal photos shown whole, at their own shape
- **What:** article cover and in-text photos were forced into fixed frames (16:9 cover, 3:2 in text), cutting 45–65% off portrait product shots (a Monolith with no top, candles with no lid). They now show at their own shape, no taller than min(80vh, 760px), centred; the space is reserved before load from `lib/data/image-sizes.json`, so nothing jumps (CLS). Article cards on /journal and "Continue reading" keep their uniform frames.
- **Why:** the user saw the blog images cropping oddly.
- **Where:** `components/journal/journal-figure.tsx`, `app/journal/[slug]/page.tsx`, `scripts/image-sizes.mjs` (run it after adding images; a photo missing from the list still shows whole, just without reserved space).
- **Check:** all 24 articles on a local production build, phone and desktop: 96 article photos, 0 cut off, all loaded.

## 2026-12-10 — Growth plan, on-site part: 3 new articles, 4 guides upgraded, links to the pages Google hasn't indexed
- **New articles:** how-to-make-your-house-smell-like-a-temple, best-diffuser-for-bathroom, anniversary-gifts-for-couples. 24 articles in all. Covers are cropped from our own product photos.
- **Upgraded guides:**
  - best-aroma-diffuser-for-home-india: title "Best Aroma Diffuser for Home in India, by Room & Budget", tables by room and by type, a section on cost.
  - best-fragrance-oils-for-diffuser-india: title "Best Diffuser Fragrance Oils for Home in India, by Room", a table of all 8 oils, a candle section.
  - how-to-use-a-waterless-diffuser: title "How to Use a Waterless Diffuser in 4 Easy Steps", new description, a steps table.
  - what-is-a-waterless-diffuser: a comparison table.
- **Category and product pages:** /range/waterless-diffusers (title "Waterless Aroma Diffusers India, from ₹3,999", "Waterless or ultrasonic?" section), /range/scented-candles (how to burn a soy candle evenly, 2 FAQs), /gifting (anniversary card, couples FAQ), /range/drift (title "The Drift Waterless Car Diffuser", description).
- **Links added** to /gifting, /range/scented-candles, /range/soft-hour, /range/the-forest, /range/the-study and what-is-a-waterless-diffuser, the six pages missing from Google.
- **Code:** journal articles can now hold a table (a markdown table in one block). Sitemap dates updated. 3 questions added to llms-facts.
- **Why:** Search Console, 10 Nov to 7 Dec (entry below): these pages sit at positions 7 to 12 with few clicks, and the temple and bathroom searches had no page of their own.
- **Not done:** links from other sites (set aside by the user). `returnFees` in the product markup: /shipping doesn't say who pays the courier on an exchange. The Pebble's voltage: the bathroom article leaves it out, because the spec on the site (AC 120V, 60Hz) doesn't match Indian mains and is still to be confirmed.
- **Where:** b04a0b7. Vercel's build of it failed and the retry, 18d4a87, went live with the same code.
- **Google:** indexing requested in Search Console for 13 pages: the six missing ones, the three new articles, how-to-use-a-waterless-diffuser, best-fragrance-oils-for-diffuser-india, best-aroma-diffuser-for-home-india and /range/waterless-diffusers. Within the hour URL inspection said "URL is on Google" for all six missing pages and all three new articles.
- **Bing:** IndexNow accepted 16 URLs.
- **Robot access:** fourth try, same "email not found" error.
- **Check:** compare the 28 days to 10 January with 107 clicks and 4,230 impressions. Watch the temple article replace the luxury-hotel one for "how to make your house smell like temple".

## 2026-12-10 — Growth plan to 10 March 2027
- **What:** `Quint-Home-SEO-Growth-Plan-Dec-2026.pdf` (kept out of this repo). Five moves, biggest first: links from other sites, Merchant Center free listings, the near-page-1 pages, the bigger subjects (gifts, cars, candles), YouTube and Pinterest. Articles drop to two a month.
- **Found:**
  - **Links report:** 2 external links, both from digiveritaz.com. No independent site links to us.
  - **Not in Google, never crawled:** /gifting, /range/scented-candles, /range/soft-hour, /range/the-forest, /range/the-study. /journal/what-is-a-waterless-diffuser was last crawled on 15 July and isn't indexed. All six return 200 with a self-canonical and are in the sitemap.
  - **Merchant listings:** 13 valid, 0 invalid. Optional `returnFees` and `validFrom` are missing on all 13.
  - **Competitors' articles (public sitemaps):** SOSA at least 11,000, InstaCuppa 2,118, Isak 114. We have 21.
- **Targets:** 250 clicks in 28 days by 31 January and 500 by 10 March (107 now); 10 linking sites by 10 March.
- **Not checked:** Merchant Center, because the browser extension blocks it. On 12 Nov the feed had not been added.

## 2026-12-10 — Search Console, 10 Nov to 7 Dec; article list re-ordered; robot access blocked by Google
- **Found (28 days):** 107 clicks, 4,230 impressions, CTR 2.5%, average position 10.6, 451 queries. The October export (30 Sep to 26 Oct) had 41 clicks and 276 impressions.
  - Most seen pages: best-fragrance-oils-for-diffuser-india (1,163 impressions, 7 clicks, position 11.6), best-aroma-diffuser-for-home-india (1,045, 11, 10.7), /range/waterless-diffusers (459, 14, 9.2).
  - how-to-use-a-waterless-diffuser: 273 impressions at position 7.6 and no clicks.
  - "how to make your house smell like temple": 124 impressions at position 8.0 and no clicks. Google shows the luxury-hotel article for it.
  - Searches with "bathroom": 26 impressions at 11.3 and no clicks. Google shows best-aroma-diffuser-for-home-india.
  - Page indexing: 48 indexed, 17 not (5 redirects, 7 crawled and not indexed, 5 discovered and not indexed). The 12 were not looked at individually.
- **Article order now (replaces the 9 Dec list):**
  1. How to make your house smell like a temple
  2. Best diffuser for a bathroom
  3. What an aroma diffuser costs in India ("how much does a diffuser cost", position 6.2)
  4. Scenting a restaurant, hotel lobby or showroom
  5. Anniversary and couple gifts for the home, by early January
  - Held back: room freshener vs diffuser, and candle burning. Search Console shows almost no searches for them yet.
- **Before new articles:** the two most seen guides sit at the foot of page 1, and how-to-use-a-waterless-diffuser needs a better title and description.
- **Data access:** Google Cloud project `quinthome-seo`, service account `seo-reports`, both APIs on, key saved outside the repo. Search Console refused the address three times with "Failed to add user: email not found", a bug others have reported for new service accounts since April 2026. GA4 was not opened: the browser extension blocks analytics.google.com.
- **Check:** add the address again as **Restricted** in Search Console, then run `seo_data.py check`.

## 2026-12-09 — Next five journal articles proposed (nothing published)
- **What:** five topics that none of the 21 live articles targets, in publishing order:
  1. Diffuser for a bathroom (Pebble). 39 phrases in the long list.
  2. Room freshener vs aroma diffuser. No live article targets "room freshener".
  3. Scenting a restaurant, hotel lobby or showroom (Monolith, Hotel Credential oils, /businesses). The sector topics from T14.
  4. Anniversary and Valentine's gifts for the home. Publish by early January.
  5. How to burn a scented candle evenly, and how long it lasts (the three candles).
- **Left out:** cooking smells (already a section of how-to-make-your-home-smell-good), best scent for the living room (best-fragrance-oils covers it room by room), cordless diffusers (belongs on the Monolith page).
- **Data used:** Clarity for the last 3 days, Google autocomplete for India on 9 Dec, the keyword lists in `marketing/seo/keywords/`. **Not seen:** Search Console and GA4. There is no service-account key and no browser was connected. The newest Search Console export is from 29 Oct.
- **Found in Clarity (3 days):** 34 sessions from Google (11 in the 13 Nov reading) and 6 from ChatGPT (12). Only two articles show any sessions: best-aroma-diffuser-for-home-india (2) and best-fragrance-oils-for-diffuser-india (1).
- **Check:** re-order the list once Search Console queries are available (`docs/seo/04-data-access.md`).

## 2026-12-08 — The Monolith: matte black is the default; gold to be priced ₹5,000 higher
- **What:**
  - The Monolith page opens on matte black (it opened on gold). The top-level photo, gallery, tagline, description and key features follow black, so do the range cards, the Product markup description and the main share JPEG (`monolith-black.jpg`, a new URL; `monolith.jpg` is the old gold one). `?finish=gold` still opens gold.
  - Merchant feed: each finish listing now carries its own finish's description (the black listing used to carry the gold text).
  - Meta description: "From {price}", and "matte black or brushed gold".
  - Guides that said "The Monolith (₹18,999), in brushed gold or matte black" now say "from ₹18,999" (journal-guides, diffuser-vs-candle-vs-agarbatti, corporate-gifts-india).
- **Why:** client decision. Gold goes up by ₹5,000 (₹18,999 → ₹23,999), black stays ₹18,999. The price is changed in Shopify, which sets every price on the site, the Offers and the feed. With black as the default, the page's first price is the lowest, matching the "from" price on the range and in the meta description.
- **Where:** `lib/data/diffusers.ts`, `lib/data/product-images.ts`, `app/feeds/products.xml/route.ts`, the three guides.
- **Check:** after the Shopify change, the page shows ₹18,999 on black and ₹23,999 on gold, the JSON-LD has one Offer per finish at those prices, and Merchant Center picks up the gold price at its next feed fetch.
- **Follow-up (same day):** gold set in Shopify to ₹23,999, compare-at ₹28,750; black unchanged. Live page and JSON-LD checked: gold ₹23,999 struck from ₹28,750, black ₹18,999 struck from ₹23,750. The gift guide's "Under ₹20,000" line (`lib/data/journal.ts`) now names the matte black Monolith; gold costs more.

## 2026-12-03 — Finding: ChatGPT shows other brands' images for Quint Home products
- **What:** ChatGPT answers about Quint Home showed images of similar products, not ours. ChatGPT takes its images largely from Bing's image index, so Bing Images was checked:
  - "Quint Home Monolith diffuser": 1 of 35 results is from quinthome.in. The rest are No17 Therapy's "Monolith Diffuser", LOOOPS's "Quint" aroma diffuser, IndiaMART and Pinterest.
  - "Quint Home diffuser": 1 of 35. Mostly LOOOPS "Quint" and Kauri "Quin".
  - "quinthome": 9 of 35. The rest are Quint Homes real estate and others.
- **Ruled out:**
  - Crawl access: robots.txt allows GPTBot, OAI-SearchBot, ChatGPT-User and bingbot, and all of them get 200 on the pages, /images/* and /_next/image.
  - Metadata: og:image and Product JSON-LD images (with brand) are present, and the sitemap lists 70 images.
  - Shopify: its product images are the same photos as the site's. The oils and candles there have no alt text, though.
- **Why it happens:**
  - Bing Webmaster Tools (client's account, checked 3 Dec) shows the setup is fine but Bing barely trusts the site yet:
    - sitemap.xml was submitted 28 Oct and read on 1 Dec with no errors (54 URLs). A stray entry submits the homepage as a sitemap and shows a harmless warning.
    - 31 of 54 URLs are indexed, including 17 under /range. Most product pages were last crawled 22–26 Oct; Monolith on 23 Oct.
    - Only **32 impressions and 2 clicks in 6 months**, and **2 backlinks**.
    - AI Performance (Copilot and partners) shows **0 citations** over 3 months.
    - IndexNow is set up (key file in /public, `marketing/seo/tools/indexnow.py`): 185 URLs submitted from 24 Oct to 29 Nov. The 19 Nov run sent the whole list as one newline-joined URL.
    - URL Inspection of /range/monolith: indexed, with one SEO/GEO notice, "Alt attribute for images is missing", 13 instances (gallery thumbnails and the oil picker).
  - With so little authority, Bing ranks other brands' pages for "Monolith diffuser" and "Quint diffuser", and ChatGPT takes its images from those.
  - Our product names collide with other brands' ("Monolith", "Quint").
  - Image file names (gold-v3-01.webp, 01.webp) don't carry the brand name.
- **Fixed the same day:**
  - Every product image now has alt text: gallery thumbnails and the free-oil picker, which were empty.
  - Every product photo's alt now ends with "– Quint Home" (`photoAlt` in `lib/data/image-alts.ts`). 0 empty alts on /range/monolith, /range/pillar, /range/terrain and /range/the-forest.
  - The IndexNow script splits pasted lists on whitespace.
- **Where:** `lib/data/image-alts.ts`, `components/product/product-gallery.tsx`, `components/product/oil-picker.tsx`, `marketing/seo/tools/indexnow.py`
- **Check / next:**
  - Product pages were re-sent via IndexNow after deploy.
  - The real lever is authority: links and brand mentions pointing to quinthome.in. Pinterest pins of our product photos linking to the product pages are the quickest way into Bing Images. Also Instagram/Facebook/LinkedIn links, Google Business Profile, press and gifting features.
  - Re-run the Bing Images queries above, and check BWT AI Performance, in 2–4 weeks.

## 2026-12-03 — "Ask AI about Quint Home" icons in the footer
- **What:** Four round icon links (ChatGPT, Google AI Mode, Perplexity, Claude) were added under the Instagram link in the footer, on every page. Each opens that assistant in a new tab with a neutral question already typed in: "Tell me about Quint Home (https://www.quinthome.in), the home fragrance brand from Mumbai: what it makes, its waterless diffusers, fragrance oils and candles, and how ordering and delivery work in India." This is the same pattern as brewant.com's footer.
- **Why:** Shoppers get a one-click independent summary of the brand, and every click puts the brand name and URL in front of the assistant. The question is neutral on purpose, because Bing's 2026 Webmaster Guidelines treat slanted or manipulative prompts as abuse. The links are `rel="noopener nofollow"`.
- **Where:** `components/layout/ask-ai.tsx`, `components/brand/ai-marks.ts` (Simple Icons, CC0), `components/layout/footer.tsx`
- **Check:** Verified on a local dev server at desktop (1440 px) and mobile (390 px): 4 links, correct URLs, hover state. To watch: AI-assistant referrals (chatgpt.com, perplexity.ai, claude.ai) in GA4 and Clarity.

## 2026-12-01 — Policy pages agree with the invoices; full address on /contact
- **What:**
  - The warranty now reads a flat "12-month limited warranty" everywhere, in place of "up to one year": /shipping (body and meta description), the journal FAQ, and the llms facts.
  - The damage report window is one rule, "within 3 days of delivery". The "3 business days" bullet on /shipping was changed to match.
  - /terms, /privacy and /shipping list only hello@quinthome.in; hello@ruseralifestyle.com is gone.
  - /contact shows the full registered address (owner's decision). The GSTIN and legal name were already there.
  - /shipping "Last updated" is now 1 December 2026.
- **Why:** points flagged in a review of the site against the new invoice terms: vague warranty, two return windows, two emails, and the E-Commerce Rules asking for the registered address.
- **Not done:** a grievance officer (name, designation, contact) is still missing from the site. The owner will send the name.
- **Where:** app/shipping/page.tsx, app/terms/page.tsx, app/privacy/page.tsx, app/contact/page.tsx, lib/data/journal.ts, lib/llms-facts.ts. The street lines come from the SUPPLIER_STREET env var.
- **Check:** local production build. /contact shows the address at 1400 px and 390 px. No "ruseralifestyle" or "up to one year" remains in the built pages. The structured data still says 3 return days (merchantReturnDays), which matches.

## 2026-11-29 — "+ Add to bag" on journal and gift-guide cards
- **What:** product cards in journal articles and on /gifting now add to the bag in one tap for oils, candles, the Pebble and the Drift (the bag drawer opens, with the candle offer). The Monolith, Loom, Pillar and Ember cards read "Choose your oil →" and link to their page, where the free oil is picked. Every card ends in the same box, so mixed rows still line up. Clarity event: `shop_card_add`.
- **Fixed on the way:** the Terrain card read no live data because Shopify files it as "quietude"; cards now use the alias-aware lookup (`commerceFor`).
- **Found:** Blanc Ritual is sold out in Shopify (paid bottle and free variant), so its cards show "Sold out". It sits in 5 journal rows.
- **Where:** components/journal/shop-block.tsx, components/journal/quick-add.tsx, lib/shop-cards.ts, lib/data/shop-items.ts, lib/shopify/commerce.ts
- **Check:** local Playwright run: Pebble added from the Diwali gifting guide at ₹3,999, drawer opened; tapping the Ember card still opens /range/ember; 390 px and 1280 px screenshots. Watch `shop_card_add` in Clarity.

## 2026-11-29 — Product cards in the six journal articles that had none
- **Found:** 15 of 21 articles carried product cards (photo, live price, Shop now). The six older ones had none or text links only:
  - the founder letter
  - waterless vs ultrasonic
  - top, heart, base
  - the Diwali gifting guide
  - the hotel-scent guide
  - Diwali room by room
- **What:** added 14 card rows, each matched to the section it follows. Examples: Hotel Credential oils after "which scent", the Monolith by the front door, candles in the under-₹2,000 band, the Pebble at the entrance. Each of the six now has `updatedAt: 2026-11-29`, which flows into the sitemap lastmod and the BlogPosting dateModified.
- **Where:** `lib/data/journal.ts`.
- **Check:** every article now has 1–4 card rows. All slugs resolve, and the cards render with live Shopify prices. IndexNow was pinged for the six URLs.

## 2026-11-27 — Ember gallery: five guide slides
- **What:** the Ember's gallery is now its first photo followed by five guide images from the client:
  - specifications
  - design callouts
  - the control panel
  - six usage steps
  - app set-up
- **How:**
  - The images were padded to 4:5 on their own white background, so the gallery's crop doesn't cut the edge labels, and saved as WebP (45–105 KB) at `public/images/diffusers/clock-at370/ember-guide-01…05.webp`.
  - Each has descriptive alt text in `lib/data/image-alts.ts`.
  - The sitemap lists them under /range/ember, with lastmod 2026-11-27 (new per-product override `PRODUCT_UPDATED`).
  - New optional `guideImages` on Diffuser replaces the specs card, later photos and key-features sheet on the page only. Product markup and the feed keep the plain photos.
- **Check:** the app slide names the app "Scent Home", while /faq and llms.txt say "the Quint Home companion app". The client has been asked which name is right.

## 2026-11-19 — AI search audit (robots, llms, sitemap) and fixes
- **Audit of the live site (all passed):**
  - All 54 sitemap URLs return 200, with a self-canonical, no noindex, one H1, a meta description and a title of 65 characters or fewer.
  - GPTBot, OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot, bingbot, Googlebot, meta-externalagent, Amazonbot and Applebot all get the Pebble page, /llms.txt, a product JPEG and a guide with a 200.
  - Product facts (50–80 sq ft, ₹3,999, bathrooms) are in the server HTML, so they're readable without JavaScript.
  - JSON-LD includes OnlineStore + WebSite site-wide, Product + Breadcrumb on products, and FAQPage + ItemList on categories. Guides carry BlogPosting + FAQPage.
- **Gaps found:**
  - Products, categories and pages had no lastmod, and revised guides showed only their publish date.
  - llms.txt still told assistants to "order two weeks before Diwali" (Diwali was 8 Nov), and candles were missing from its gift budgets.
  - There were no buying facts (payment, delivery, exchanges, warranty) and no direct "which one to buy" answers.
  - llms-full had no FAQ.
- **What changed:**
  - **Sitemap:** every URL now has a true lastmod, taken from the git history of the files that render it (`UPDATED` in `app/sitemap.ts`), and guides use updatedAt. Bump the date in the same commit as a content change.
  - **llms.txt:**
    - New "Buying, delivery and returns" section: PayU payment methods, dispatch and delivery, exchange within 3 days, 1-year limited warranty, oil life, no Wi-Fi, GST invoice.
    - New "Which one to buy" section, by room and need.
    - New "Common questions, answered in full" section, linking 17 guides.
    - Gifting is year-round, has a candle band under ₹2,000, and links /gifting plus the occasion guides. New file `lib/llms-facts.ts`; `lib/gifting.ts` reworked.
  - **llms-full.txt:**
    - same buying facts and chooser
    - the full /faq and every category page's FAQ
    - an "Updated:" line on revised guides
    - article headings demoted below the article title
  - **FAQ data:** moved to `lib/data/faq.ts`, so the page and llms-full share one copy.
  - **robots.txt:** named Claude-SearchBot, meta-externalagent, Amazonbot, DuckAssistBot and MistralAI-User, with the same rules as everyone else.
  - **Organization JSON-LD:** added knowsAbout, areaServed India and taxID (the GSTIN already shown on /contact).
- **Found, not changed:** the Pebble's spec sheet lists power as "AC 120V ~ 60Hz", a US rating; Indian mains is 230V 50Hz. The client has been asked to confirm the real input rating.
- **Check:** IndexNow is pinged for every sitemap URL plus the llms files after the deploy. Watch Bing Webmaster (once connected) for recrawls.

## 2026-11-17 — Product images for AI search: JPEG main images everywhere; audit of ChatGPT's complaints
- **Reported** (a ChatGPT answer the user pasted):
  - It could not reliably pick Quint Home's real product images, and some didn't render.
  - It saw conflicting facts: Pebble 161–250 vs 50–80 sq ft, Ember ₹8,799 vs ₹7,999, the Pebble with or without a free oil.
- **Audit of the live site:**
  - **Facts are consistent today:**
    - The Pebble shows 50–80 sq ft and no free oil; the Ember is ₹8,799 on the page and in the JSON-LD offer.
    - The conflicts come from copies indexed before 3 Nov (free oil) and 16 Nov (coverage).
  - **Images and markup already in place:**
    - Every product page has its own og:image / twitter:image and a complete Product JSON-LD (brand, MPN, SKU, offers, shipping, returns, 5 images).
    - Alt text is per photo, and the image sitemap lists all photos.
    - OAI-SearchBot, ChatGPT-User, PerplexityBot and bingbot all get images with a 200.
  - **Gap:** every image was WebP, which some apps and AI chat tools don't display.
- **What changed:**
  - **JPEGs:** `public/images/products/<slug>.jpg` (19 files: 17 products plus Monolith gold and black), helper `lib/data/product-images.ts`.
  - **Where they are used:**
    - product og:image / twitter:image, with alt "<name> by Quint Home"
    - first in the Product JSON-LD image list (the WebP gallery follows)
    - Google Shopping `g:image_link` (each finish gets its own)
    - an `Image:` line for every product in llms-full.txt
  - **Also:** the duplicate "(50–80 sq ft)" removed from the Pebble's llms-full coverage line.
- **Check:**
  - **Local dev:** all 17 product pages have og = twitter = first JSON-LD image = `/images/products/<slug>.jpg`, served 200 image/jpeg; the feed has 18 image_links, all JPEG; llms-full has 17 Image lines.
  - **Build:** the production build passes.
  - **Next:**
    - Re-submit the product URLs (IndexNow; Bing Webmaster URL submission) so AI indexes refresh.
    - Apply to ChatGPT's merchant programme with `/feeds/products.xml`.
    - Guide copy states prices in text (₹8,799 etc.); update it if Shopify prices change (the cards and markup are live).

## 2026-11-16 — Pebble coverage 50–80 sq ft and "bathrooms"; Ember retitled
- **What** (from the client: "pebble change to 50–80 sq ft and add bathroom", "next try updating ember"):
  - **Pebble data:**
    - Coverage 50–80 sq ft (was 161–250); label "Bathrooms, 50–80 sq ft"; highlight "made for bathrooms"; bestFor Bathrooms, Powder Rooms, Compact Spaces.
    - Description: "made for bathrooms and small spaces of 50–80 sq ft".
    - New key-features image `key-features/pebble-v2.webp` (new file name because of the 30-day image cache).
  - **Copy:** every mention of 161–250 sq ft, and every recommendation of the Pebble for passages, kitchens or hallways, rewritten across 3 data files, 3 guides, the category room table and /gifting. It is now bathroom, powder room, pooja corner or a small foyer.
  - **Google Shopping:** feed title "The Pebble Plug-In Waterless Diffuser for Bathrooms".
  - **Ember:** "The Ember Bedroom Diffuser with Clock"; description "waterless bedroom diffuser with an LED clock that sets itself and a soft breathing light… up to 540 sq ft, free 50 ml oil".
  - **Ad creatives** (`PPC Creatives/`, not on the site):
    - New `Pebble/QuintHome-Pebble-01-v2.png` and `QuintHome-Pebble-KeyFeatures-v2.png`.
    - The old ad still said "Includes a free 50 ml fragrance oil" and carried a "FREE 50 ML OIL" stamp; the Pebble has had no free oil since 3 Nov. Now "Add a 50 ml oil from ₹899", with a "MADE FOR BATHROOMS · 50–80 SQ FT" stamp.
    - `Meta-Ad-Copy.md` corrected the same way.
- **Check:**
  - **Local dev:** the Pebble page shows 50–80 sq ft and Bathrooms, with no 161 / 250 / "kitchens, hallways" left; the gallery uses pebble-v2; the Ember title and description render; the feed title is updated; no JS errors.
  - **Build:** the production build passes.
  - **Client action:** replace the Pebble ad in Meta Ads Manager if the old free-oil version is running.

## 2026-11-16 — Outreach plan for mentions and links (not sent)
- **What:** `marketing/seo/outreach/`:
  - `outreach-targets.csv`: 45 targets (15 P1, 22 P2, 8 P3) across Indian lifestyle and interiors publications, gifting sections, Mumbai, Delhi and Bengaluru design studios, home and decor creators, directories and B2B listings, and client-credit categories. Contacts are only those published on each target's own site, or public handles.
  - `pitch-templates.md`: 5 templates (gifting editor, interiors "hotel feel at home", designer collaboration, creator collaboration, client credit).
  - `outreach-plan.md`: order, one follow-up after 7 days, tracking fields, sample budget, target of 5–10 mentions in 8 weeks.
- **Why:** few other sites mention or link to quinthome.in, which caps how well the new guides can rank.
- **Check:**
  - Researched by an agent with web search. AD India, GoodHomes, Vogue India, GQ India, Mint, CN Traveller India and Mid-day blocked automated reads, so they are only partly covered.
  - **Needs the client:** approval of the list and sample budget, and the names of hotel, office and boutique clients for the credit rows.
  - **Status:** nothing sent.

## 2026-11-16 — Six P1 guides and five page retitles from the keyword shortlist
- **Six guides,** written by parallel agents against a shared brief (facts only from lib/data, no health claims, no brand names) and reviewed before publishing. Each is in `lib/data/guides/`, wired in through `lib/data/guides/index.ts`:

  | Page | Target searches |
  |---|---|
  | `/journal/first-rain-smell-at-home` | smell of first rain, first rain home fragrance / room freshener / car (says plainly "fresh florals, not wet earth / geeli mitti") |
  | `/journal/diffuser-for-bedroom` | diffuser for bedroom, quiet diffuser, diffuser oil for sleep (explicitly no sleep claims), candles for bedroom |
  | `/journal/diffuser-vs-candle-vs-agarbatti` | aroma diffuser vs candle, agarbatti vs diffuser (no claims about smoke beyond that it exists) |
  | `/journal/corporate-gifts-india` | corporate gift ideas for employees / clients / Diwali (no logo, wrap or delivery-date promises) |
  | `/journal/are-diffusers-safe-for-pets-and-babies` | waterless diffuser safe for pets / dogs / cats, baby's room (brand wording + IFRA + placement, ask your vet or paediatrician) |
  | `/journal/how-to-make-your-home-smell-good` | after cooking, with pets, like a temple / mandir, like a spa, smell expensive (no odour-removal or purifying claims) |

- **Retitles:**

  | Page | New title / change |
  |---|---|
  | First Rain | "First Rain Fragrance Oil: Petrichor Florals" (the guide was retitled "Smell of First Rain at Home" so the two don't compete) |
  | Pebble | "The Pebble Plug-In Diffuser for Bathrooms" |
  | Monolith | description adds "battery-operated" |
  | Candles | "Luxury Scented Candles, Hand-Poured Soy Wax" |
  | Car guide | "Luxury Car Perfume or Car Diffuser? The Long-Lasting Pick", plus sections on which lasts longer and what feels premium |

- **Links in:**
  - **Category pages:** read-next links on the waterless diffusers, fragrance oils and scented candles pages.
  - **/gifting:** the corporate gifts occasion.
  - **Existing guides:**
    - large-room and how-to → bedroom
    - office and housewarming → corporate gifts
    - car → First Rain
    - pooja article and home-smell temple section → agarbatti comparison
- **Review fixes:**
  - Candle cost "about ₹38 an hour at its full burn time" (45 hours is "up to").
  - Bedroom sizing line reworded.
  - Facts checked against data: Loom leak-proof, Pillar and Ember USB 5V, candle care wording, the Pebble's 16-day shut-off from the FAQ.
- **Check:**
  - **Local dev:** all 11 changed pages have titles of 48–58 characters and descriptions of 139–154; BlogPosting + FAQPage (5–6 questions) on the guides; 159 internal links all 200; no JS errors.
  - **Build:** the production build passes.
  - **Next:** IndexNow (done on deploy) and request indexing in Search Console.

## 2026-11-16 — Keyword research: shortlist of 127, long list of 5,711
- **Found:**
  - **Data sources:**
    - Semrush has no API units, and Google Trends answers 429 to automated requests, so no search volumes were available.
    - Google autocomplete (India, hl=en-IN gl=in): 42 seeds × 33 suffixes gave 9,848 phrases, 5,711 after de-noising (foreign retailers, perfume and hair terms and the like removed).
    - Competition: phrases matched against the sitemaps of Azhara, The Aroma Aisle, SOSA, Isak, House of Aroma and Fruik (InstaCuppa's topics from the 2 Nov research; its site and Nyne's refused us).
  - **Theme sizes** (autocomplete phrases):

    | Theme | Phrases | Theme | Phrases |
    |---|---|---|---|
    | Diffusers | 1,487 | Gifting | 872 |
    | Candles | 772 | Car | 749 |
    | Fragrance oils | 645 | Hotel | 574 |
    | First rain | 347 | Office | 294 |
    | Comparisons | 173 | Home smell | 172 |
    | Safety | 157 | Use & care | 153 |
    | Room size | 46 | Bathroom | 39 |
    | Bedroom & sleep | 21 | | |

  - **Open gaps:**
    - First rain (fragrance oil, home fragrance, room freshener, car): 0 competitors.
    - Bedroom and sleep; bathroom (Pebble); "luxury car perfume / premium / long lasting".
    - Diffuser vs candle, agarbatti vs diffuser; how to make the home smell good (after cooking, with pets, like a temple / mandir).
    - Diffuser pet and baby safety; corporate gifts.
    - Commercial: restaurant, showroom and hotel-lobby diffusers (T14 sector pages).
- **Why:** the user asked for keywords with demand in less crowded spaces.
- **Where:** `marketing/seo/keywords/`:
  - `quint-home-keyword-shortlist.csv` (127 rows: intent, fit, autocomplete evidence, competitors, crowding, page, action, P1/P2/P3, blank Keyword Planner columns)
  - `quint-home-keyword-longlist.csv`
  - `keyword-planner-upload.txt`
  - the scripts
- **Next:**
  - Pull volumes from Google Keyword Planner using the upload file, or get Semrush units, and merge them.
  - **Build P1:** bedroom guide, First Rain page and guide, diffuser vs candle, car guide retitle, Pebble / bathroom, candles "luxury" optimisation, corporate gifts, safety guide, home-smell guide.

## 2026-11-13 — Weeks 1 and 2: branded 404, Hotel Fragrance Oils, four guides, /gifting, photo alts
- **What:**
  - **Branded 404** (`app/not-found.tsx`, plan T15):
    - Header, footer, the three categories with photos, the guides, WhatsApp; status 404 and noindex.
    - "Were you looking for …?" finds a product named in a broken address. ChatGPT's garbled "/ — My favourite for design- Monolith: …" now offers The Monolith; "/shop/grand-lobby-oil" offers Grand Lobby.
  - **`/range/hotel-fragrance-oils`:**
    - A category page of a new "hotel" kind: Grand Lobby, The Arrival, Monolith, Pillar.
    - Copy on what makes a home smell like a hotel, choosing between the two oils, diffusers and cost per day, with ItemList + BreadcrumbList + FAQPage markup.
    - No hotel brand names. It is in the sitemap and llms.txt, and the fragrance oils page links to it.
  - **Four guides** (`lib/data/journal-guides.ts`):

    | Page | Target searches |
    |---|---|
    | `/journal/diffuser-for-large-room` | diffuser for large room, what size diffuser, 3BHK |
    | `/journal/best-fragrance-oils-for-diffuser-india` | best fragrance oil for diffuser India, the eight oils by room |
    | `/journal/diffuser-for-office` | diffuser for office, reception, scent marketing; leads to /businesses (part of T14) |
    | `/journal/housewarming-and-wedding-gifts-india` | housewarming / griha pravesh and wedding gifts by budget |

  - **`/gifting` hub** (T20): gifts by budget (under ₹2,000, under ₹5,000, ₹8,000–12,000, the Monolith) as live-priced Shop blocks, occasion guides, bulk orders through /businesses, and FAQ and breadcrumb markup.
  - **Quick fixes:**
    - **First Rain:** retitled "First Rain: Petrichor Florals Fragrance Oil" ("petrichor florals" is the catalogue's own wording; the description says "fresh, not earthy", so no "geeli mitti").
    - **Wording:** "nebulising / cold-air" added to the waterless category page and the waterless vs ultrasonic article.
    - **Footer:** a Guides column on every page (choosing a diffuser, large room, hotel oils, best oils, gift guide).
    - **Guides:** each of the 2 Nov guides now shows a product card before its first heading.
  - **Photo descriptions** (T17): `lib/data/image-alts.ts` gives each of the 40 diffuser and candle gallery photos its own alt text, written from the photo, plus a bottle and notes line for each oil.
  - **T24:** `poweredByHeader: false`; `app/manifest.ts` (name, colours, icons).
  - **Code:** `lib/shop-cards.ts` holds the shared live-priced card builder (journal and /gifting).
- **Why:** the 13 Nov plan, weeks 1 and 2, and the leak from the garbled ChatGPT link.
- **Check:**
  - **Local dev:**
    - Titles are 49–60 characters including " · Quint Home"; descriptions 147–152.
    - FAQPage on all six new pages, and 87 internal links all 200.
    - Shop cards match live prices. The 404 returns 404 + noindex with the right suggestion.
    - The Monolith has 6 distinct alts. Phones: no sideways scroll on /gifting, the hotel page, the office guide, the 404 and the home page.
  - **Build:** the production build passes.
  - **Next:**
    - Submit the new URLs through IndexNow and request indexing in Search Console.
    - Week 3: corporate gifts under ₹5,000, bedroom guide, consent banner (T23).

## 2026-11-13 — Progress check: search traffic reaching category and product pages; plan status
- **Found** (Clarity, 11–13 Nov, against 29–31 Oct):
  - **Google organic: 4 → 11.**
    - No longer homepage-only: /range/waterless-diffusers 6, /range/monolith 3, /range/drift 3, plus grand-lobby, ember and pebble 2 each, and terrain 1.
  - **ChatGPT: 16 → 12.** It lands on /range/fragrance-oils (5) and / (5).
  - **5 completed payments** returned from PayU, e.g. order #1028, ₹9,898. The user reports more impressions and clicks, and orders.
  - **Facebook / Instagram: 158 → 2.** Meta ads look paused.
  - **Broken ChatGPT link:** ChatGPT sent a visitor to a garbled URL ("/ — My favourite for design- Monolith: …"), which returns a bare Next.js 404. There is no app/not-found.tsx (T15 incomplete).
- **October plan:**
  - Done (16): T1–T13 except partials, T16, T18, T21.
  - Partly (6): T15 404, T17 alt texts (all 5 Monolith photos share one), T19 byline / author, T22 sitemap lastmod, T24 manifest and x-powered-by, T26 email platform.
  - Open (4):
    - T14 business sector pages
    - T20 /gifting
    - T23 consent banner
    - T25: still two redirect hops (http://quinthome.in → https://quinthome.in → www), and functions run in iad1 (`x-vercel-id: bom1::iad1`)
- **November plan:** week 1 (Hotel Fragrance Oils page, large-room guide, quick fixes) not started. The Merchant Center feed isn't connected.
- **Where:** `marketing/seo/Quint-Home-SEO-Progress-and-Next-Steps-13-Nov.pdf` (source `marketing/seo/src/progress-nov.html`).
- **Next (13 Nov – 3 Dec):**
  - **Week 1:** branded 404, Hotel Fragrance Oils page, large-room guide, quick fixes.
  - **Week 2:** best oils guide, office guide, wedding / housewarming guide with /gifting, alt texts, manifest.
  - **Week 3:** corporate gifts under ₹5,000, bedroom guide, consent banner, refresh the 2 Nov guides.
  - **From the client:** a 28-day Search Console export, Merchant Center steps, the Vercel one-hop redirect, the Meta ads status.

## 2026-11-12 — Google store panel: Customer Reviews survey, Merchant Center logos
- **Found:** Merchant Center shows the website verified and claimed, but "Provided by you 0, found by Google 11": the feed was never added. The user wants a brand panel like Mokobara's.
  - That panel is built by Google from Merchant Center:
    - logo
    - store rating and the Top Quality Store badge
    - free delivery and returns (from the shipping and returns settings)
    - chat (from the customer-service contact)
    - trending products (from the feed)
- **What changed:**
  - **Google Customer Reviews survey** (merchant 5876359718), for the store rating and the Top Quality Store badge:
    - When Pay is pressed, the checkout keeps the buyer's email in that tab's sessionStorage only.
    - The thank-you page loads Google's opt-in box with the order number, the email, country IN and an estimated delivery date of 8 weekdays.
    - The email is then deleted. Nothing travels in URLs or through our server.
    - Shown bottom left, clear of the WhatsApp button.
  - **Privacy policy:** a line on the survey under "Reviews & Public Content".
  - **Logos for Merchant Center** (in the user's Downloads, not the repo): square wordmark 1200×1200, square monogram 1200×1200, wide 2000×500.
- **Why:** a store rating, logo and delivery and returns badges in Google's brand panel, and eligibility for the Top Quality Store badge.
- **Where:** `lib/analytics/customer-reviews.ts`, `components/analytics/google-customer-reviews.tsx`, `components/checkout/checkout-form.tsx`, `app/order/confirmed/page.tsx`, `app/privacy/page.tsx`.
- **Check:**
  - **Local dev:**
    - With an email saved, the thank-you page loads platform.js and the surveyoptin module, and the email is removed from the tab.
    - On a reload or with no email, nothing is loaded. No page errors.
    - An order on Thu 12 Nov gets an estimated delivery of 24 Nov.
  - **Next (user, in Merchant Center):**
    - Turn on Customer Reviews under Growth → Manage programs.
    - Add the feed as a data source, and upload the logos under Business info → Brand.
    - Set shipping and returns, and rename the business "Quint Home".
    - Stars show once enough reviews collect.

## 2026-11-12 — Merchant Center: contact details, per-finish links, a place for the verification code
- **Found:** the user set up Google Merchant Center (account 5876359718), but products weren't showing.
  - **Fine from outside:**
    - The feed `/feeds/products.xml` has 18 items, with every required field and prices and stock that match the site.
    - Googlebot, Storebot-Google and Googlebot-Image all get the pages, feed and images (200), and robots.txt allows them.
    - Shipping, returns, privacy and terms are live.
  - **Gaps:**
    - The site carries no google-site-verification tag, so Merchant Center can't verify and claim it unless verification goes through Search Console or DNS.
    - The contact page showed only email and WhatsApp, a common reason for "misrepresentation" holds on new accounts.
    - The black Monolith's feed link opened the gold page.
- **What changed:**
  - **Contact details:**
    - The contact page shows the phone number (+91 98196 16668), "Quint Home is a brand of Rusera Lifestyle", "Mumbai, India" and the GSTIN.
    - The footer shows the phone and "Rusera Lifestyle · Mumbai, India".
    - Per the user, there is no street address or PIN anywhere (it is a home): the PIN is removed from the OnlineStore markup, and the checkout PIN placeholder is now 400001.
  - **Per-finish links:** feed links for finishes carry `?finish=gold` / `?finish=black`, and the product page opens on that finish (read on the client, so the page stays static).
  - **Verification code:** `GOOGLE_VERIFICATION` in `app/layout.tsx` takes Merchant Center's google-site-verification code; the Vercel env var still works.
- **Why:** to get products approved and showing in Google Shopping and free listings.
- **Where:** `app/contact/page.tsx`, `components/layout/footer.tsx`, `app/layout.tsx`, `components/product/diffuser-hero.tsx`, `app/feeds/products.xml/route.ts`, `components/checkout/checkout-form.tsx`.
- **Check:**
  - **Local dev:**
    - The contact page and footer show the phone and business name, and no PIN.
    - `/range/monolith?finish=black` opens on Black with black photos; an unknown finish falls back to Gold; a click still changes the finish; no hydration errors.
    - Feed links carry the finish. The production build passes.
  - **Next (user, in Merchant Center):**
    - Business info → Website → Add an HTML tag; send the code, then Verify and Claim.
    - Add the feed as a scheduled daily fetch.
    - Set shipping (free over ₹5,000, else ₹99; 0–3 days handling, 3–5 transit) and returns (3 days, exchange).
    - Turn on free listings.
    - Check Products → Needs attention.

## 2026-11-02 — Competitor keyword research and an 8-week plan of action
- **Found** (sitemaps and live pages of 8 Indian brands, 2 Nov):
  - **Azhara** (azhara.in) is the closest rival.
    - Same hotel and waterless angle; waterless diffusers ₹6,999–₹25,499; free oil with every diffuser.
    - 54 guides and 1,549 "[designer perfume] fragrance oil" pages.
  - **The Aroma Aisle** has 32 buying-intent posts with "India" in the titles. Its main product link returns 404.
  - **SOSA** has 41,021 mostly machine-made posts, including 34 hotel-chain pages.
  - **InstaCuppa** owns "Best Aroma Diffuser for Home in India (2026)".
  - **Isak** has 99 posts and owns "first rain" for perfume.
  - **House of Aroma** has 116 posts and gifting categories.
  - **Nyne** and **Fruik** have no SEO content.
  - "Nynue" = Nyne and "Azara" = Azhara; "word fruik" is probably Fruik (thefruik.com), not yet confirmed.
  - **Gaps:**
    - room-size / large-room and hotel fragrance oil
    - best oils for diffusers, and office / scent marketing
    - gifts (housewarming, corporate under ₹5,000)
    - diffuser vs candle and agarbatti vs diffuser
    - pages by room, cordless, running cost and safety
    - the "nebuliser" and "cold-air" names
    - petrichor wording for First Rain (position 30.7)
  - **Not to copy:** designer "dupe" oils, hotel brand names (trademark risk), mass AI content, fake city pages, years in URLs.
- **Why:** the user asked for keyword research on Indian diffuser competitors and a plan of action.
- **Where:**
  - The plan: `marketing/seo/Quint-Home-Competitor-Keyword-Plan.pdf`, source `marketing/seo/src/competitors.html`.
  - Raw sitemaps were kept in the session scratchpad, not the repo.
- **Check / next:** for 3 Nov – 28 Dec:
  - Two pages a week, starting with a Hotel Fragrance Oils page and "Diffuser for a Large Room".
  - Week 1 quick fixes:
    - retitle First Rain
    - add "nebuliser" and "cold-air" to the waterless pages
    - a footer Guides block
  - Client decisions: free-shipping threshold, tester kit, founder byline, Search Console access.

## 2026-11-02 — Five buying guides that sell, with product cards and interlinking
- **What:** five new journal pages, each built on a keyword gap from the 31 Oct research:

  | Page | Target searches |
  |---|---|
  | `/journal/best-aroma-diffuser-for-home-india` | best aroma diffuser for home in India, aroma diffuser price in India, for large room / bedroom |
  | `/journal/waterless-diffuser-vs-reed-diffuser` | waterless vs reed diffuser, reed vs aroma / electric diffuser |
  | `/journal/fragrance-oil-vs-essential-oil` | fragrance oil vs essential oil, can you use fragrance oil in a diffuser, hotel fragrance oil |
  | `/journal/how-to-use-a-waterless-diffuser` | how to use a waterless diffuser, how long it lasts, refills, placement |
  | `/journal/car-diffuser-vs-car-perfume` | car diffuser India, car perfume vs car diffuser, best car perfume India |

  - **How each page is built:**
    - It answers its question in the first paragraph.
    - Question-style H2s throughout.
    - A closing FAQ, emitted as FAQPage markup.
    - Two or three "Shop" blocks of product cards.
  - **Shop blocks:** a new journal block, `[[shop: slug, slug | label]]`, shows picture, type, the deciding fact, live Shopify price with strikethrough, a "Free 50 ml oil" or "Hotel Credential" badge beside the text (never over the photo), and Shop now / Sold out.
  - **Interlinking:**
    - The new pages link to each other, to the category and product pages, and to the scent finder.
    - The waterless vs ultrasonic, luxury hotel and notes articles now link to the new pages.
    - The waterless diffusers, fragrance oils and candles category pages list them under "read next".
  - **Facts:** everything comes from lib/data (manufacturer coverage, live prices, 45–60 days a bottle, IFRA, the Pebble's 8/16-hour cycle and 16-day shut-off). There are no claims about other brands. The Drift's bottle size isn't published, so no figure is given for how long it lasts.
- **Why:** almost all organic clicks were brand searches, and these phrases came from Google autocomplete (India). The user asked for five pages that bring traffic and sell like ads, with interlinking.
- **Where:**
  - Content: `lib/data/journal-guides.ts`, `lib/data/journal.ts`, `lib/data/category-pages.ts`
  - Shop blocks: `lib/data/shop-items.ts`, `components/journal/shop-block.tsx`, `app/journal/[slug]/page.tsx`
  - Feeds and markup: `app/llms-full.txt/route.ts` (shop blocks become product links), `lib/structured-data.ts` (word count skips them)
- **Check:**
  - **Local dev:** titles are 52–58 characters and descriptions 142–155. Each page has BlogPosting + FAQPage + BreadcrumbList markup and 5–6 FAQ questions. All 64 internal links return 200.
  - **Product cards:** live prices match the shop. Checked on desktop and phone, with no sideways scroll.
  - **Feeds and build:** the sitemap lists 11 articles, llms-full has no raw tokens, and the production build passes.
  - **Next:**
    - Submit the five URLs through IndexNow and request indexing in Search Console.
    - Watch impressions for the target phrases over 4–6 weeks.

## 2026-11-02 — Specs slide moved to second place in product galleries
- **What:**
  - **Diffuser and oil pages:** the gallery now runs first photo, Specs, the other photos, then the key-features sheet. The Specs used to follow all the photos.
  - **Candle pages** have no Specs slide and are unchanged.
  - The product feed and image sitemap are unaffected, since they read the photo list, not the gallery.
- **Why:** client's request (gallery order). This replaces the order recorded on 19 Oct.
- **Where:** `components/product/product-gallery.tsx`.
- **Check:** local dev, desktop and phone: Monolith, Pebble and First Rain read photo > Specs > photos; The Forest is unchanged; no JS errors.

## 2026-11-02 — The Pebble is sold without a free oil
- **What:**
  - **Product page and meta description:** the Pebble no longer offers "Choose your free oil", and its meta description drops "Free 50 ml oil included".
  - **Copy:** pages that said "every room diffuser ships with a free oil" now name the four that do (Monolith, Pillar, Ember, Loom) and say the Pebble and the Drift are sold on their own. This covers:
    - the waterless diffusers and fragrance oils category pages
    - four journal pieces, including the Diwali guide, whose FAQ is now "Do the Pebble and the Drift come with a free oil?"
    - /range, the oil pages, the empty bag
    - llms.txt and llms-full.txt
    - the gifting text
  - **Checkout:** checkout now refuses a free bottle against a Pebble or a Drift. Before this, any diffuser, the Drift included, counted towards a free oil.
  - **Oil pages:** "Add a diffuser" no longer notes a complimentary oil on a Pebble or Drift line.
- **Why:** the client confirmed the free-oil offer doesn't apply to the Pebble. The site was offering it.
- **Where:**
  - Data and checkout: `lib/data/diffusers.ts`, `lib/cart-gift.ts` (`isDiffuserVariant`), `lib/checkout-notices.ts`
  - Product components: `components/product/{oil-hero,pair-bundle,diffuser-hero}.tsx`
  - Copy: `lib/data/{category-pages,journal}.ts`, `lib/gifting.ts`, `app/range/page.tsx`, `components/cart/cart-view.tsx`, `app/llms*.txt`
- **Check:**
  - **Local dev:** the Pebble page has no oil picker and reads "Add an oil"; adding it puts only the Pebble in the bag (₹3,999 + ₹99 shipping). The Monolith still adds its free Terrain. No JS errors.
  - **Checkout check:** Monolith + free oil is allowed; Pebble + free oil and Drift + free oil are refused; the Pebble alone is allowed.
  - **Watch:** a bag built before the deploy with a Pebble and a free oil is refused at checkout with a notice. If one was paid in that window, settlement writes a placeholder order for staff.

## 2026-10-31 — Investigation: impressions, clicks and AI visits falling; keyword gaps
- **Reported:** Search Console impressions and clicks falling after the 26 Oct peak, and fewer visits from AI tools.
- **Found:**
  - **Clarity, 3-day windows:** 26–28 Oct against 29–31 Oct.
    - Google organic: 18 → 4.
    - ChatGPT: 24 → 16.
    - Facebook: 118 → 158.
    - All sessions: 233 → 267.
    - Search and AI visits still land on `/` only, which points to brand searches.
  - **Site health:** all 37 sitemap URLs fetch as Googlebot with 200, self canonicals and no noindex; robots.txt is fine. Nothing technical explains the fall.
  - **Likely cause:** search traffic is almost all brand. In the 30 Sep–26 Oct export, "quint home" took 15 of 41 clicks and the homepage 27 of 41. At about 10 impressions a day, a few fewer people searching the name shows as a steep drop. Non-brand pages aren't in Google's results yet.
  - **Keyword research:**
    - Google autocomplete, India, 31 Oct, gives phrases without volumes. Semrush is still out of API units.
    - **Already covered** by a page: waterless diffuser (for home, for large rooms, India), fragrance oil for diffuser, hotel fragrance for home, scented candles for Diwali / gift set, soy wax candles, corporate Diwali gifts.
    - **No page yet:** waterless vs reed diffuser, fragrance oil vs essential oil (and "can you use fragrance oils in a diffuser"), how to use or clean a waterless diffuser, aroma diffuser for hotels / office / showroom, scented candles vs diffusers, best diffuser for a large room. Many phrases end in "reddit", so AI answers and buyers lean on forum threads.
  - **Bing:** not checkable by script (it serves bots junk results). Bing Webmaster Tools is still not set up, and ChatGPT search draws on Bing.
- **Why:** the user asked why impressions and clicks are falling, and how to rank and pull traffic beyond technical SEO.
- **Where:** `marketing/analytics/clarity.py`, a live sitemap crawl, Google autocomplete (`hl=en-IN`, `gl=in`).
- **Next:**
  - A fresh Search Console export (last 7 days against the previous 7), or API access, to confirm it is brand demand.
  - Request indexing for the 3 category pages and 5 articles.
  - Set up Bing Webmaster Tools and submit to Merchant Center.
  - Write the comparison pages listed above.

## 2026-10-31 — GA4 starts straight after the Meta PageView again
- **What:** gtag.js now loads after the pixel's first request to `facebook.com/tr`, with a 1.5 s fallback (it was 2.5 s).
- **Why:** Meta now sends the PageView as a POST beacon to `/tr/`, with no `ev=PageView` in the URL, so the old match never fired.
  - From 28 to 31 Oct GA4 waited for the fallback on every page and started at about 3.1 s; its page_view went out at about 3.5–3.8 s.
  - Visitors who left in the first few seconds weren't counted, so GA4's figures for 28–31 Oct are understated. Search Console and Clarity aren't affected.
- **Where:** `components/analytics/gtag-after-meta.tsx`.
- **Check:** local dev server, fast connection: on `/` and `/range/the-forest`, gtag.js loaded 0.25–0.35 s after Meta's first request, with both GET and POST, and the GA4 page_view followed about 0.5 s later. Next, check on the live site after deploy.

## 2026-10-29 — Diwali band replaced by a homepage popup; signups reported as leads
- **What:**
  - **The popup:** at the user's request, the Diwali band under the hero is gone, replaced by a popup on the homepage only (`components/sections/diwali-popup.tsx`) offering the Diwali picks by email and a link to the guide.
    - **When:** after 8 seconds or a third of the way down the page, not on arrival.
    - **How often:** once per visitor (localStorage `qh:diwali-popup-2026`).
    - **Layout:** a bottom panel on phones, a centred card with the candle photo on computers.
    - **Closing:** Escape, the ×, "No thanks" or a click outside; it closes itself after a signup.
    - **Season:** rendered only until 9 Nov (`lib/seasonal.ts`).
  - **Leads:** a first-time signup from any form now sends Meta "Lead" (content_name "Newsletter signup") and GA4 "generate_lead" (lead_source newsletter_<source>), as the business enquiry form does.
  - The announcement-bar link to the guide stays.
- **Why:** the user found the band didn't look right. The delay avoids an intrusive interstitial on mobile (a Google page-experience risk) and leaves ad visitors the page they clicked through to.
- **Where:**
  - `components/sections/diwali-popup.tsx` (new); `components/sections/diwali-band.tsx` removed
  - `components/home/home-sections.tsx`, `components/layout/newsletter-form.tsx`, `app/actions/newsletter.ts`
  - `lib/newsletter/store.ts` (the source label now reads "Diwali popup (homepage)")
- **Check:**
  - **Local dev, phone:** not shown at 3 s, shown at about 9 s; Escape closes it and a reload keeps it closed.
  - **Local dev, desktop:** scrolling a third of the way opens it at about 4 s; a signup is stored with source diwali, queues generate_lead and closes the popup.
  - Production build passes.

## 2026-10-29 — Diwali push, better snippets for Monolith, Pillar and First Rain, email signups
- **What:**
  - **Snippets:** products can now carry their own search title and description (`seoTitle` / `seoDescription`, with "{price}" filled live).
    - Monolith: "The Monolith Cordless Waterless Diffuser" (cordless, gold or black, 1,075 sq ft, free oil).
    - Pillar: "The Pillar Dual-Scent Waterless Diffuser" (two oils at once, 540 sq ft).
    - First Rain: "First Rain Fragrance Oil: the Smell After Rain"; its page copy now says "first rain". Not "petrichor": the oil is fresh and floral, not earthy.
  - **Diwali guide:**
    - Search title "Diwali Gift Ideas 2026: Premium & Corporate Gifts", updatedAt 29 Oct.
    - The stale "order by Tuesday 27 October" line is replaced by advice that stays true: up to eight business days door to door, no promised date.
  - **Internal links to the guide:** a Diwali band under the homepage hero, and a link in the site-wide announcement bar. Both switch off after 9 Nov (`lib/seasonal.ts`).
  - **Email signups:** in the Diwali band, at the end of every journal piece, and in the footer as before.
    - Each signup now goes to the site's own list (Redis `qh:nl:subs`, with its source) as well as to Shopify as a customer accepting marketing.
    - The list is at /admin/subscribers: totals, source, unsubscribe and delete, and a CSV of subscribed addresses for Shopify Email. Open to staff and the marketing sign-in.
- **Why:**
  - From the Search Console export of 29 Oct: Monolith at position 4.6 with 35 impressions and no clicks; the Diwali guide at about 10.
  - The user asked to let visitors subscribe so they can be emailed.
- **Where:**
  - `lib/types.ts`, `app/range/[slug]/page.tsx`, `lib/data/{diffusers,oils,journal}.ts`
  - `lib/seasonal.ts`, `components/sections/diwali-band.tsx`, `components/layout/announcement-bar.tsx`, `components/home/home-sections.tsx`
  - `app/journal/[slug]/page.tsx`
  - `lib/newsletter/store.ts`, `app/actions/newsletter.ts`, `components/layout/newsletter-form.tsx`
  - `app/admin/(protected)/subscribers/page.tsx`, `app/api/admin/subscribers/route.ts`, the admin nav and dashboard
- **Check:**
  - **Local dev, file store:**
    - Signups from the Diwali band, a journal piece and the footer recorded their sources; a repeat says "already on the list"; a bad address is refused.
    - New titles and descriptions render with live prices.
  - **Admin:**
    - The dashboard tile and list work; unsubscribe and delete work; the CSV holds subscribed addresses only.
    - The marketing sign-in reaches Subscribers but not staff pages.
    - Signed-out export and actions return 401.
  - Production build passes.
  - **Watch:** Search Console CTR on /range/monolith, /range/pillar and the Diwali guide over 2–3 weeks.

## 2026-10-29 — Search Console export, 30 Sep–26 Oct (web)
- **Found:**
  - **Totals:** 41 clicks, 276 impressions, CTR 14.9%. Impressions by week: 58 → 64 → 79 → 75 (the last week has 6 days); clicks 11 → 3 → 15 → 12. Peak day 26 Oct: 23 impressions, 4 clicks.
  - **Brand-led:**
    - "quint home": 15 clicks, 31 impressions, position 1.19, CTR 48%.
    - Homepage: 27 of 41 clicks, position 2.7.
    - /contact, /about, /range, /shipping and /terms sit at positions 2.5–4 with few clicks, which reads as sitelinks under brand searches.
  - **Product snippets:** 101 impressions, 7 clicks, position 10.6 (product markup is working).
  - **Mobile vs desktop:** mobile position 4.9, CTR 16%; desktop 9.4, CTR 12.5%. India has 196 of 276 impressions and all clicks but one.
  - **Non-brand barely visible:** "pillar diffuser" 19, "first rain perfume" 54, "first rain" 27, "scenting services" 85. Listed queries cover only 51 of 276 impressions; the rest are hidden by Google.
  - **Impressions but no clicks:** /range/monolith (35, position 4.6), /businesses (27), /journal (23), /range/pillar (23), /journal/diwali-gifting-guide (18, position 10.3), /range/first-rain (21, position 30.7).
  - **Not in the data yet:** the 3 category pages (live 24 Oct) and 5 of 6 journal articles.
  - **Old URLs:** /shop/ember, /shop/the-arrival and /shop/shoreline still show; all 301 to /range/ (checked live).
- **Why:** the user shared the export after asking how to keep impressions rising.
- **Where:** Search Console export supplied by the user (Chart, Queries, Pages, Countries, Devices, Search appearance).
- **Check / next:**
  - Request indexing for the 3 category pages and 5 articles.
  - Lift the Diwali guide from position about 10 before Diwali.
  - Make the Monolith and Pillar snippets more compelling.
  - Add petrichor / "smell of first rain" wording to First Rain.
  - Connect the Search Console API for weekly tracking.

## 2026-10-29 — Data connections and search health check (impressions at their highest)
- **Found, per source:**
  - **Search Console API:** not connected. `~/.config/quinthome/seo.json` names `sc-domain:quinthome.in`, but `google-service-account.json` was never added, so the impressions graph is visible only in the Search Console UI.
  - **GA4 Data API:** not connected (no property ID, no key).
  - **Semrush:** `no_api_units` on the corporate sub-account.
  - **Gmail (campaign@ inbox):** no Search Console mail for quinthome.in in 60 days, so the property belongs to another Google account.
  - **Clarity Data Export:** working. Last 3 days: 233 sessions; Google organic 18 (about 6 a day, against about 2.6 a day over the 30 days to 17 Oct); ChatGPT 24 (about 8 a day, against about 1.5); Facebook 118. Search and AI landings are on `/` only, which points to brand queries; no category, product or journal page landings showed.
  - **Bing:** `site:quinthome.in` shows no results; the site is still not in Bing's index.
- **Site health:** all 37 sitemap URLs return 200 with self canonicals, one H1, sensible title and description lengths and no noindex. Structured data: Product on 17 pages, AggregateRating on 2, FAQPage on 8, BreadcrumbList on 27. robots.txt, sitemap, llms.txt, the product feed and the IndexNow key all respond.
- **Why:** the user reported Search Console impressions at their highest and asked what is working and how to keep it rising.
- **Where:** `marketing/seo/tools/seo_data.py check`, `marketing/analytics/clarity.py` (Channel/Source and URL/Channel, 3 days), a live crawl of the sitemap.
- **Check / next:**
  - Connect Search Console (service account or a user on the property) to see queries and pages.
  - Verify Bing Webmaster (import from Search Console) and submit the sitemap.
  - Gather reviews: only 2 of 17 products have rating markup.
  - Merchant Center free listings with /feeds/products.xml.
  - Semrush units.

## 2026-10-28 — No hero video on phones; forced reflows; the № sign
- **What:** phones no longer get the homepage video.
  - The first slide on phones is the couple photograph (`hero-lounge-mobile.webp`, q75 via the image optimiser). It sits in the video's slot as a phone-only `<source>` in the same `<picture>`, so the HTML is the same for every screen.
  - The other phone slides are unchanged and advance every 5 s.
  - Tablet and desktop keep the video. On phones the `<video>` is hidden, never played and `preload="none"`, so the MP4 is never requested.
  - The lounge slide is now desktop-only, since phones already open on it.
- **Also, from the PageSpeed report of 1:36 PM (after the first deploy):**
  - **Mobile PageSpeed:** 60. FCP 2.9 s, LCP 6.7 s, TBT 350 ms, SI 5.0 s; the 1:08 PM run had FCP 3.2 s, LCP 8.9 s, TBT 130 ms, SI 5.6 s.
  - **Forced reflow (36 ms, first party):** `FadeUp` read `getBoundingClientRect` on mount (35 components), and the header read `offsetHeight` and the hero's rect, then wrote `--header-h`. Now:
    - FadeUp takes "on screen at mount" from an IntersectionObserver's first report.
    - The header measures itself with a ResizeObserver.
    - "Past the hero" comes from an IntersectionObserver with the header's height cut off the top.
    - Hide-on-scroll still uses scroll deltas, now only from scroll events.
  - **№ sign:** the "№" labels pulled in Inter's 19 KB Cyrillic file on the critical chain (PageSpeed's network dependency tree). It is now a 1.3 KB cut of the same glyph (`public/fonts/inter-numero.woff2`), in the same "Inter Extras" face as ₹.
- **Why:** even after load, the 1.4 MB video was half the phone homepage's weight and kept Lighthouse's Speed Index at about 4.6 s.
- **Where:** `components/sections/hero.tsx`, `components/motion/fade-up.tsx`, `components/layout/header.tsx`, `app/globals.css`, `public/fonts/inter-numero.woff2`.
- **Check:**
  - Production build, phone: no .mp4 requests, the first image is the couple photo, the next slide arrives after 5 s, no console errors. Desktop still plays the video.
  - Lighthouse 13.5 mobile, local medians of 3: page weight 2,803 → 1,369 KB, Speed Index 4.6 → 1.4 s, FCP 1.4 → 1.1 s; LCP 4.6 → 4.8 s and score 73 → 71, within run-to-run noise.
  - The couple photo is about 38 KB as the first image, against the 20 KB video frame; the Peace poster would be about 10 KB.
  - **With the reflow and № fixes too (local medians of 3):** score 73, FCP 1.2 s, LCP 4.6 s, TBT 329 ms, Speed Index 2.1 s, 1,351 KB.
    - First-party forced reflows are gone. What remains is Embla's slide measurement (about 8 ms) and about 50 ms Lighthouse cannot attribute.
    - No Google extra font file is requested.
  - **Header and fade-ups checked on phone and desktop:**
    - The header is see-through over the hero, solid past it, hides on scroll down and returns on scroll up.
    - `--header-h` is 76/80 px.
    - Fade-ups: on screen at load stay visible; off screen they hide and slide in.
  - **Screenshots:** identical before and after on /about, /range/scented-candles, /range/the-forest, /range/monolith, the desktop homepage and a client-side navigation. Only the phone hero changed.

## 2026-10-28 — Meta Pixel in the first HTML; lighter first load on phones (page speed, Core Web Vitals)
- **Found:** the candle campaign (Digi_Sales_Candle_9/OCT) counted a landing page view for only 21% of link clicks. A phone on slow 4G (1.6 Mbps, 150 ms, 4× CPU), measured on the live site:
  - Pages appeared in 1.6–2.0 s.
  - Meta's PageView left only at 9.6 s (home), 6.2 s (/range/scented-candles) and 6.8 s (/range/the-forest), so anyone who left sooner was a click with no landing page view.
  - Cause: the pixel was added only after the app had loaded and hydrated (afterInteractive, then also gated by StorefrontOnly from 25 Oct).
  - Lighthouse mobile: home 42 (LCP 10.1 s), candles 83.
  - A third-party report flagged DOM size, INP and mobile-friendliness. DOM size is fine (713 nodes on home). The viewport tag is present, and the page is served normally to every bot UA tried, so those two flags were the tool failing to load the page. Taps after load measured 56–88 ms at 4× CPU, inside the 200 ms INP threshold.
- **What:**
  - **Meta Pixel:** its base code is a plain `<script>` in `<head>`, with a preload of fbevents.js and preconnects to both Meta hosts. It skips /admin and pdf.* itself. Route-change PageViews are unchanged.
  - **GA4:** gtag.js is fetched once the PageView has gone, or after 2.5 s. Its config and events still queue in order.
  - **Hero video:** starts after the load event; the still frame is the first paint as before.
  - **Hero images:** the hidden slides' images wait for the load event too.
  - **₹ sign:** comes from a 1.2 KB cut of Inter (`public/fonts/inter-rupee.woff2`) instead of the 84 KB latin-ext file every price pulled in.
- **Where:** `components/analytics/meta-pixel-base.tsx` (new), `app/layout.tsx`, `components/analytics/meta-pixel.tsx`, `components/analytics/gtag-after-meta.tsx` (new), `components/analytics/google-analytics.tsx`, `components/sections/hero.tsx`, `app/globals.css`, `public/fonts/inter-rupee.woff2`, `next.config.ts` (/fonts cached like /images), `components/sections/diffuser-showcase.tsx`.
- **Check:** the same test, against a production build:
  - Meta PageView at 5.2 s on home, 5.2–5.4 s on candles and 5.2 s on The Forest; 1.0–1.4 s on typical 4G (was 1.4–2.4 s).
  - One PageView per landing and one per client-side page change. ViewContent still sent on product pages. GA4 page_view and view_item still sent. No fbq and no events on /admin.
  - **Watch:** landing page views ÷ link clicks in Ads Manager over the 5–7 days after deploy, by placement.
  - **Not done (needs a design call):** Literata's optical-size axis costs 114 KB of the 219 KB serif download.
- **PageSpeed list, same day (Lighthouse 13.5, homepage), item by item:**
  - **Improve image delivery:** diffuser cards had `sizes` of 100vw on phones and 30vw on tablets, but the cards are 84% and 46% wide. Now `(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 80vw` (`components/sections/diffuser-showcase.tsx`). The rest of the estimate is recompression of hero photos at q90. Those now load after the page, so they were left alone (design call).
  - **Render-blocking requests:** tried `experimental.inlineCss` and reverted it. It put the CSS in the HTML three times (32 → 80 KB compressed) and lowered the mobile score from 76 to 66 (TBT 280 → 500 ms). Noted in `next.config.ts`.
  - **Use efficient cache lifetimes:** only Meta and Clarity scripts, whose cache times are set by those companies. Own assets are already long-cached; /fonts added.
  - **Legacy JavaScript:** 14 KB is Next.js's own built-in polyfills (no opt-out), 12.5 KB is in fbevents.js.
  - **Reduce unused JavaScript:** mostly gtag.js, fbevents.js and the pixel config.
  - **Avoid enormous network payloads:** the hero video (1.4 MB phone, 3.6 MB desktop; already 0.6 and 1.5 Mbps). It now loads after the page.
  - **Forced reflow and DOM size:** pass.
- **Live after deploy (66eb80b, live about 45 s after the push), same tests:**
  - **Slow 4G:** the page appears at about 1.1 s (was 1.6–2.0 s). Meta PageView at 5.5 s on home (was 9.6 s), 5.2 s on /range/scented-candles (was 6.2 s) and 5.8 s on /range/the-forest (was 6.8 s).
  - **Typical 4G:** PageView at 1.2–1.4 s (was 1.4–2.4 s).
  - **Events:** PageView + ViewContent on a product landing, PageView per client-side page change, nothing on /admin.
  - **Lighthouse 13.5 mobile, 3 runs:** before 67/73/71, after 73/64/60, a swing of 60–73 for one page on one machine. Medians: FCP 1.7 → 1.2 s and LCP 4.2 → 3.8 s; TBT and Speed Index within noise. Speed Index may be slightly worse because the hero video now starts after load.
  - **Found, not caused by this change:** GA4 `view_item` is missing when a visitor lands directly on a product page; it is only sent after a client-side page change.
- **Lighthouse on localhost vs live:** mobile medians of 3 runs, live 71 against 73 locally, with blocking time 432 → 307 ms and first paint 1.7 → 1.4 s. Localhost is HTTP/1.1 with no CDN, which inflates Lantern's simulated LCP (4.6 vs 4.2 s live), so re-run PageSpeed on the live site after deploy. Removing the fbevents preload made no Lighthouse difference but delayed the PageView by up to 0.5 s, so it stays.

## 2026-10-24 — H1s with search phrases, favicon fix, shop and site-name markup (plan §07, T19)
- **Found (brand search for "quint home"):**
  - **Favicon:** blank white circle. The icon was a white mark on a transparent ground, which disappears on Google's white circle.
  - **Site name:** shown as "quinthome.in".
  - **Old title and description:** Google showed "Quint Home — Waterless Diffusers & Fragrance Oils, Mumbai", from before T13. It hasn't re-crawled since.
  - **Sitelinks:** Contact, About, Shipping, Terms and "Scent your space." (the /businesses H1). Not yet the category pages, which went live this week.
  - **Business Profile panel:** "E-commerce service", no phone, no reviews. Its description lists reed diffusers and wardrobe products the site doesn't sell.
- **Favicon:** the same monogram in white on a solid verdant (#293329) square: `app/favicon.ico` (16/32/48), `app/icon.png` (512) and a new `app/apple-icon.png` (180). Source tile in `public/images/brand/favicon-tile-512.png`.
- **H1s:** every page still has exactly one, and each now carries the search phrase from the plan. The brand line stays as the large type.
  - **Home:** the hidden H1 is gone. The first line under the video is now the H1: "Waterless diffusers that elevate your home. Fragrance oils that stay with you." (was "Objects… / Fragrances…", an H2).
  - **/range, /journal, /businesses, /faq, /contact:** the small label above the headline is now part of the H1. Each has a search phrase, e.g. "Scent marketing for hotels, offices & retail" + "Scent your space."
  - **/about:** "Quintessence" plus a screen-reader-only ": the story of Quint Home".
  - **/find-your-scent:** a visible H1, "Find your fragrance oil".
  - **Products:** the H1 is the name plus its kind, e.g. "The Monolith, Waterless aroma diffuser", "Terrain, Fragrance oil for diffusers · 50 ml", "The Forest… Bergamot & Vetiver soy candle". On Hotel Credential oils the badge moved beside the stars.
- **H2s:**
  - **Home:** "A waterless diffuser for every room", "A library of fragrance oils, made the way perfumers do", "Set your diffuser once…".
  - **Duplicate fixed:** the homepage's "It started in Udaipur." (same as /about) is now "It started in a hotel in Udaipur."
  - **Product pages:** the section labels are now H2s: Overview / The notes on oil pages, About the… / Key features on diffuser pages, and "The other soy candles" on candle pages.
  - **/faq:** groups renamed "The Diffusers", "The Fragrance Oils", "The App & Controls", and each question is an H3.
  - **/businesses:** "Commercial Diffusers", "Bulk Diffusers & Oils".
- **Homepage links:** "Waterless Diffusers", "Fragrance Oils" and "Soy Candles" now go to the three category pages. The old "Reed Diffusers & Candles" link is gone, since reed diffusers aren't sold.
- **Markup:**
  - **Organization:** now `OnlineStore`, with legalName Rusera Lifestyle, an ImageObject logo, a customer-service contactPoint, an address (Mumbai, Maharashtra, 400019, IN; no street, as the registered address is a home) and the return policy.
  - **WebSite:** gains alternateName "QuintHome" and "Quint Home India", and inLanguage en-IN.
  - **Product:** up to 5 images (was 1).
- **Accessibility:** a small-text terracotta (`--color-clay-text` #b55423) for the candle notes label and the discount pills (was 4.4:1). The FAQ list was an invalid `<dl>`.
- **Where:** app/page.tsx, layout.tsx, range, about, journal, businesses, faq, contact, find-your-scent pages; components/sections (smart-home, diffuser-showcase, scent-library, how-to-use, founder-teaser); components/product (diffuser-hero, oil-hero, candle-page, candle-compare, price-tag, add-to-bag); lib/structured-data.ts; app/globals.css.
- **Check:**
  - Lighthouse on the production build: accessibility 100 and SEO 100 on /, /range, /businesses, /faq, /journal, /find-your-scent, /range/monolith, /range/loom, /range/grand-lobby and /range/the-forest.
  - Watch the brand result in Google over 1–3 weeks for the new favicon, "Quint Home" as site name, the new title and description, and category sitelinks.
  - Request indexing of the homepage in Search Console to speed it up.

## 2026-10-24 — The Loom: Bluetooth and app control removed
- **What:** The Loom was listed as Bluetooth and app-controlled. It is set by hand at its knob only (client correction). Removed from:
  - the product data: the Bluetooth setting, description, overview bullets, key features and the "Connectivity" spec. Its meta description no longer says "with app scheduling", and its Product markup now reads "No app".
  - the key-features image, remade as `key-features/loom-v2.webp` ("Simple knob control").
  - /range/waterless-diffusers: the room table, the box copy and the FAQ. The meta description now says "App control on three" (was "on most").
  - /faq: two answers.
  - three articles: the waterless article, the Diwali gift guide and the hotel-scent article.
  - the comparison table on every diffuser page ("Knob (no app)", was "App + knob").
  - llms.txt, the print catalogue copy, and the Loom Meta ad image and copy (in "PPC Creatives").
- **Why:** an untrue feature claim on the page, in search results and in ads.
- **Where:** `lib/data/diffusers.ts`, `category-pages.ts`, `journal.ts`, `app/faq/page.tsx`, `app/llms.txt/route.ts`, `marketing/catalogue/copy.json`.
- **Check:** /range/loom shows no Bluetooth or app. The Shopify product description for the Loom (Admin) and any live Meta ad using the old image still need checking by hand. The printed catalogue PDF needs re-exporting from the updated copy.

## 2026-10-24 — Site QA sweep: accessibility and legibility fixes
- **What:** A full check of the live site after the week's changes.
  - Crawl of all 37 sitemap pages: no broken links or assets (1,615 checked).
  - Phone-width check of every page: no layout breaks or console errors.
  - Shopping flow: add to bag, bag, checkout all work.
  - Lighthouse found and these were fixed:
    - **Closed bag drawer** was hidden from screen readers but its buttons could still be reached by keyboard (`aria-hidden-focus`, every page). It is now `inert` when closed.
    - **Low contrast:** the "Specs" gallery thumbnail (2.35:1, 6.7 px) and "Swipe to compare" (3.1:1). Both now in full secondary grey at a readable size.
    - **Heading order:** category pages went H1 → H3 (product names); a screen-reader-only H2 now heads the grid. The footer newsletter heading was an H3 straight after the page H1 on short pages such as /checkout; it is now an H2.
    - **Legible text (SEO):** oil pages had 59.7% of text at 12 px or more, just under Lighthouse's 60% bar. The most common small size, 11.84 px, is now 12 px (21 places, no visible change), and the oil spec labels went from 7.4 px to 8.6 px, matching the diffuser pages.
  - **Bag wording:** said "Shipping & taxes calculated at checkout" though prices include GST. Now "Prices include GST. Shipping is free over ₹5,000, otherwise ₹99." The full bag page no longer says taxes are added at checkout.
- **Why:** not a plan ticket; found in this sweep. Lighthouse accessibility and legibility feed Google's page-experience signals, and the old bag wording could make shoppers expect a higher total.
- **Where:** `components/cart/cart-drawer.tsx`, `cart-view.tsx`, `product/product-gallery.tsx`, `product/oil-hero.tsx`, `sections/diffuser-compare.tsx`, `sections/category-page.tsx`, `layout/footer.tsx`, `app/range/page.tsx`.
- **Check:** Lighthouse on the production build: accessibility 100 on /, /range/terrain, /range/monolith, /range/waterless-diffusers, /range/fragrance-oils and /checkout (was 93–96); SEO 100 except /checkout at 63, which is noindex on purpose. Best practices stays at 79 because Meta Pixel and Clarity set third-party cookies; that clears only with a consent banner (T23).

## 2026-10-24 — Four articles, breadcrumbs, oil list on the quiz page (plan Weeks 1–2, T16, T18)
- **Articles (journal now 6):**
  - Rewritten: "Waterless vs Ultrasonic Diffuser: Which Is Better?" (`what-is-a-waterless-diffuser`, 1,539 words, was ~250).
  - New: "How to Make Your Home Smell Like a Luxury Hotel" (1,492 words).
  - New: "Diwali Scents for the Pooja Room and Living Room" (1,402 words).
  - Updated: the Diwali gift guide (1,510 words). It adds the three soy candles, the Drift as sold without an oil or app, and order timing for Diwali on 8 Nov (Dhanteras 6 Nov), with no promised dates.
  - Each answers the question in its first two sentences, uses question H2s, links 2–4 products plus a category page and a related article, and closes with "Questions". All facts come from lib/data, the FAQ and /shipping. The unsupported "1 to 3 percent" figure from the old waterless post is gone.
- **Article pages:** `**bold**` now renders. A closing "## Questions" block is emitted as FAQPage markup (6, 6, 3 and 4 questions). The " · Quint Home" suffix is added only where the title stays within 60 characters. Each article has its own `seoDescription` (≤155).
- **Breadcrumbs (T16):** every product page shows a linked trail, Home › The Range › {Category} › {Product}, and its BreadcrumbList now includes the category page.
- **Find Your Scent (T18):** all eight oils listed as links under the quiz, server-rendered.
- **Copy fixes:** The Palace / The Forest / The Study room suggestions on /range/scented-candles now match lib/data/candles.ts. The FAQ's Pebble answer says "24-hour cyclic timer" (8 h on, 16 off), not "8-hour".
- **Where:** `lib/data/journal.ts`, `app/journal/[slug]/page.tsx`, `components/layout/breadcrumbs.tsx`, the three product components, `app/range/[slug]/page.tsx`, `app/find-your-scent/page.tsx`, `lib/data/category-pages.ts`, `app/faq/page.tsx`.
- **Check:** local build: all five article pages 200, no literal asterisks, FAQPage present, no broken images, phone width; sitemap 37 URLs. Next: IndexNow and Search Console indexing requests for the two new articles. Watch: the gift guide's price bands assume today's markdowns.

## 2026-10-24 — Titles and descriptions from the plan's rewrite sheet (plan T13)
- **What:** every page in the sitemap now has a title of 60 characters or fewer and a description of 155 or fewer. Home, /range, /about, /journal, /businesses, /faq, /find-your-scent and /contact take the section 07 wording. /businesses says "We reply within 48 hours" (what the page promises) instead of "Proposal in 48 hours"; /faq keeps its description until the FAQ is expanded.
- **Product templates:** diffusers read "The Monolith Waterless Diffuser, 1,075 sq ft" (coverage as the page shows it, so the Ember and Pillar say 540, not the raw 538), the Drift "Waterless Car Diffuser". Oils read "{Name} Fragrance Oil for Diffusers, 50 ml"; the Hotel Credential oils "{Name} Hotel Fragrance Oil, 50 ml". Candles read "{Name} Soy Candle, {Notes}". Descriptions carry the live Shopify price.
- **Journal:** new `seoDescription` field (falls back to the excerpt), set on the two articles not being rewritten; "Top, Heart and Base Notes, Explained" and "Why Your Home Deserves Scent That Was Designed" as their search titles.
- **Not changed:** H1s. The plan's H1 wording changes visible design (e.g. the homepage hero), so it waits for the client's approval.
- **Where:** `app/range/[slug]/page.tsx`, the eight page files, `app/journal/[slug]/page.tsx`, `lib/data/journal.ts`, `lib/types.ts`.
- **Check:** local build, all 35 sitemap pages measured: no title over 60, no description over 155 apart from the two articles being rewritten today.

## 2026-10-24 — Homepage video, caching, AVIF and share images (plan T5, T7, T12)
- **Hero video (T5):** one 4.7 MB file for every device is now two: a 3.6 MB desktop file and a 1.4 MB phone file cut to the 4:5 crop phones already showed (same framing). A still of the first frame shows at once under each (`fetchpriority=high`), so the hero is never blank and the first paint is a 20–50 KB image. Three unused videos removed (`hero-3.mp4`, `hero-5.mp4`, `hero-deep.mp4`, 15.8 MB).
- **Caching (T7):** `/images/*` and `/videos/*` cached 30 days (`max-age=2592000, stale-while-revalidate=604800`) instead of `max-age=0`; optimised images cached 31 days and served as AVIF first, WebP second. **Rule from now on:** replace a photo under a new file name (the `-v2` convention), never overwrite one.
- **Share images (T12):** a 1200×630 default (`/images/og/quint-home.jpg`) on every page without its own, and `og:locale en_IN` everywhere. Product and journal pages keep their own photographs. Still open: product share images are WebP, which some WhatsApp versions won't preview; og:url is set only on product, journal and category pages.
- **Where:** `components/sections/hero.tsx`, `public/videos/`, `public/images/hero-3-poster*.webp`, `next.config.ts`, `lib/seo.ts`, `app/layout.tsx`, `app/range/[slug]/page.tsx`, `app/journal/[slug]/page.tsx`, `components/sections/category-page.tsx`.
- **Check:** local build: cache headers present, `/_next/image` returns `image/avif`; phones request only `hero-3-mobile.mp4`, desktops only `hero-3-desktop.mp4`, both play with the still shown first; og:image on /journal, /faq, /businesses, /about. Lighthouse on the live homepage after deploy.

## 2026-10-24 — Three category pages live (plan T9)
- **What:** `/range/waterless-diffusers`, `/range/fragrance-oils` and `/range/scented-candles`. Each has the plan's title, description and H1 (section 07), a visible breadcrumb, every product in the category with its live price (sold-out last), 370–560 words of guide copy under question-style H2s, an FAQ, and ItemList + BreadcrumbList + FAQPage markup. The diffuser page has a room-size table; the candle page pairs each candle with the oil that shares its notes. The header Range menu, the footer and the product pages' "All scents" / candle links now point to these pages instead of `/range#…` anchors or `/range?category=oils`. They're added to the sitemap (32 → 35 URLs) and to llms.txt.
- **Also:** the FAQ's "Under 18 dB" claim is replaced. No spec supports it; the Pillar is rated at 35 dB or less, and the answer now says so.
- **Why:** audit #6 / plan T9: nothing on the site could rank for "waterless diffuser", "fragrance oil for diffuser" or "soy candles". Also T8: no false claims.
- **Where:** `lib/data/category-pages.ts` (copy, from lib/data facts only), `components/sections/category-page.tsx`, `app/range/{waterless-diffusers,fragrance-oils,scented-candles}/page.tsx`, header, footer, sitemap, llms.txt, `app/faq/page.tsx`.
- **Check:** local build: titles 56/52/43 characters, descriptions 152/144/131, canonical self, 6/8/3 products, no JS errors, no sideways scroll on a phone. Next: request indexing for the three URLs in Search Console and push them through IndexNow.

## 2026-10-24 — Business enquiry form works; false subscription claims removed
- **What:** the /businesses form now sends. Each enquiry is emailed to hello@quinthome.in (`ENQUIRY_TO` overrides), with Reply-To set to the enquirer, and a copy is kept in Redis (`qh:enq`, newest 500). A sent enquiry fires GA4 `generate_lead` and Meta `Lead`. There's a honeypot, a 3-second timing check and 5 per hour per address. Type of space is now a list. The three invented client testimonials on /businesses are removed. "Subscribe and save 15% on refills" (/range) and "Subscribe & Save on refills" (oil pages) are replaced with the real offer: the free first 50 ml, 45–60 days a bottle, refills from ₹899.
- **Why:** audit #4 (critical) / plan T4: every enquiry was being lost. Audit #8 / #9 / plan T8: placeholder testimonials and a subscription that was never built.
- **Where:** `app/actions/enquiry.ts`, `components/business/enquiry-form.tsx`, `app/businesses/page.tsx`, `app/range/page.tsx`, `components/product/oil-hero.tsx`.
- **Check:** on a local build: a bad email is refused with a message, a send reaches Resend's test inbox and shows the thank-you, `generate_lead` is queued, no JS errors. Not yet done: tagging the enquirer in Shopify (the rest of T4).

## 2026-10-24 — Plan status review (end of Week 1)
- **Done (7 of 26 tickets):** T1 canonicals, T10 product schema, T11 product feed, T21 llms files (candles), plus most of T2 (GA4 + shop events), T3 (Search Console) and T6 (Clarity after load, 20 Oct; Meta Pixel kept as is for ad optimisation). /refunds is permanent (half of T15). Off-plan but on the brief: real customer reviews with aggregateRating markup (brief item #9), placeholder testimonials no longer shown.
- **Found live, still wrong:** the /businesses "Submit enquiry" button does nothing (`type="button"`, no handler), so business enquiries are lost (audit #4, T4, critical). "Subscribe & Save" is still promised on /range and the oil pages, although subscriptions are off (T8). Candles are not linked from the homepage (T8). Product titles run past 60 characters, e.g. the Monolith at 66 (T13).
- **Not started:** T4, T5 (hero still `preload="auto"`, 4.7 MB, no poster), T7 (images and videos `max-age=0`, WebP only), T9 category pages, T12 share images (none on /journal, /faq, /businesses), T14, T16–T20, T22–T26. ISR runs in iad1 (Washington), not Mumbai (T25); http://quinthome.in takes 2 hops.
- **Content and off-page:** 0 of 16 articles; no email platform chosen, so the 27 Oct Diwali email is at risk; Bing Webmaster Tools, Merchant Center submission and Business Profile not confirmed.
- **KPI check:** homepage mobile Lighthouse 30 → 63 (target 70+); product pages 75 → 67–78 after the Clarity change; sitemap 32 URLs (target 50+).

## 2026-10-19 — Key-features sheet moved to the last gallery slide
- **What:** on each diffuser page the key-features image is now the last slide, after the Specs card, instead of slide 2. It is now a separate `featuresImage` field rather than an entry in `gallery`, so it no longer appears as an extra image in `/feeds/products.xml` or the image sitemap. Those carry product photos only, which is what Google Merchant expects for additional images.
- **Why:** client's request (gallery order).
- **Where:** `components/product/product-gallery.tsx` (new `after` slides), `components/product/diffuser-hero.tsx`, `lib/data/diffusers.ts`, `lib/types.ts`.
- **Check:** all 6 diffusers show photos, then Specs, then Features (Monolith in both finishes).

## 2026-10-19 — Customer reviews on every product page; product-page CRO pass
- **What:** customers can now write reviews on all 17 product pages. Each page shows stars + average + count under the product name, and a reviews section (average, star breakdown, review list, "Write a review") above the comparison block. Reviews are held for staff approval at `/admin/reviews` and only approved ones are shown. The Product markup now carries `aggregateRating` and up to 5 `review` entries, built from the same approved reviews the page renders. With none approved, nothing is emitted, so no product has stars in the markup yet. Same release: a 5-point overview dropdown under each diffuser's name; a trust strip under Add to bag (free shipping rule, 3-day dispatch, secure PayU checkout, warranty/exchange); a key-features image as gallery slide 2 on each diffuser; the included-oil picker moved into a popup; the Drift no longer says it ships with an oil.
- **Why:** audit item "Missing aggregateRating / review" (Search Console product snippets). Stars can only be real: the site had no review data, so ratings were not invented.
- **Where:** `lib/reviews/store.ts`, `lib/redis.ts`, `app/actions/reviews.ts`, `components/reviews/*`, `app/admin/(protected)/reviews/`, `app/api/admin/reviews/route.ts`, `lib/structured-data.ts`, `app/range/[slug]/page.tsx`, product components; images in `public/images/diffusers/key-features/`.
- **Check:** after the first reviews are approved, run the page through Google's Rich Results Test and watch Search Console → Product snippets for the warning clearing. Add a line about reviews (name and city published, email private) to the privacy policy.

## 2026-10-17 — Google Analytics 4 switched on (G-T5Y716X7TM)
- **What:** GA4 measurement id `G-T5Y716X7TM` set as the default in `lib/analytics/ga4.ts` (public id, like the Clarity and Pixel ids; `NEXT_PUBLIC_GA_ID` in Vercel would override it). The site's own GA4 code is used; the snippet from Google was not pasted in, which would double-count.
- **Where:** commit `166946b`.
- **Check:** live status `tracking.googleAnalytics: true`; a real browser on /range/grand-lobby loaded gtag.js for G-T5Y716X7TM and sent `page_view` to Google Analytics. Shop events (view_item, add_to_cart, begin_checkout, purchase) were verified on a local build earlier.
- **Next (in GA4):** add `payu.in` and `secure.payu.in` as unwanted referrals, link Search Console, data retention 14 months, mark `purchase` as a key event (docs/seo/02, steps 4–7).

## 2026-10-17 — All pages pushed to Bing via IndexNow
- **What:** all 32 sitemap URLs submitted through IndexNow (answered 202 Accepted). Shared with Bing, Yandex, Seznam and Naver.
- **Why:** Bing returned no quinthome.in results, and ChatGPT search draws on Bing.
- **Where:** key file `public/5ed755914118f6e5f3030d2349826e16.txt`; script `marketing/seo/tools/indexnow.py` (re-run after publishing or changing pages, or pass specific paths).
- **Next:** Bing Webmaster Tools import (docs/seo/05) to see Bing's index status directly.

## 2026-10-17 — Catalogue made legible to shopping and answer engines (AEO/GEO)
- **Product markup:** one `Offer` per paid variant (Monolith's Gold and Black, replacing `AggregateOffer`), each with SKU (Shopify variant id; diffusers also keep model as MPN), `priceValidUntil`, `shippingDetails` (₹99 under ₹5,000, otherwise free; 0–3 days handling, 3–5 days transit; India) and `hasMerchantReturnPolicy` (3-day window, exchange, by mail), matching /shipping. Plan T10, audit #7.
- **Product feed:** `/feeds/products.xml`, Google Merchant format, 18 items (Monolith per finish), live Shopify prices with compare-at as sale price, stock, shipping. For Google Merchant Center and ChatGPT's merchant programme. Plan T11.
- **llms-full.txt** now includes the 3 candles (audit #29).
- **Contradictions fixed** (audit #27/#28): the Drift ships without an oil (Diwali guide, gifting text) and without an app (FAQ, two answers); the Pebble described as waterless, no "drops… mist"; /range meta no longer says "Bluetooth"; llms.txt "/range" line includes candles.
- **Where:** `lib/structured-data.ts`, `app/feeds/products.xml/route.ts`, `app/llms-full.txt/route.ts`, `app/llms.txt/route.ts`, `app/faq/page.tsx`, `lib/gifting.ts`, `lib/data/journal.ts`, `lib/data/diffusers.ts`, `app/range/page.tsx`. Commit `e172ff9`.
- **Check:** verified on a local build (feed 18 items, Monolith two offers, oil shipping ₹99, candles in llms-full, FAQ text), then live (feed 200, key file served). Next: Google Rich Results Test on a product page; submit the feed in Merchant Center; apply to ChatGPT merchants.

## 2026-10-17 — Investigation: ChatGPT orders stopped
- **Reported:** many earlier orders came from ChatGPT, then orders stopped suddenly.
- **Checked on the live site (all fine):**
  - AI crawlers (GPTBot, OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot) plus Googlebot and Bingbot get full pages and `/llms.txt`, identical to a browser, with no firewall challenge. robots.txt allows them all.
  - ChatGPT-style links (`?utm_source=chatgpt.com`), old `/shop/…` links and the Diwali guide all open (200).
  - Checkout end to end, up to PayU's payment page, works for a diffuser with its free oil, a hotel oil, a candle and the Pebble. PayU showed "Total Payable ₹1798" with UPI, cards, net banking, wallets and EMI.
  - All products in stock except Blanc Ritual (sold out, marked OutOfStock).
- **Found:** Bing returns no quinthome.in results for the brand (automated check, not conclusive). ChatGPT search leans on Bing, and the site was never added to Bing Webmaster Tools.
- **Clarity, last 30 days (user):** sessions by source: Facebook 155, Google 77, ChatGPT 44, Instagram 24, Direct 7, WhatsApp (l.wl.co) 7, secure.payu.in 5 (returns from the payment page). Real-user speed 82/100 from 186 page views: LCP 3.9 s, INP 200 ms, CLS 0.
- **Not yet checkable:** whether payments since 10 Oct reached Shopify as orders (PayU webhook set-up and a live paid test were still pending from the 10 Oct checkout rework), and the ChatGPT traffic trend (needs Clarity or GA4).
- **Next:** (1) compare PayU successful transactions with Shopify orders since 10 Oct, (2) Clarity referrer chatgpt.com trend, (3) Bing Webmaster import + IndexNow, (4) AEO/GEO work below.
- **Side effect:** the test created about 5 abandoned checkouts named "Test Claude-Check" and opened one PayU page (transaction QHMVBGH4720018D004B5, unpaid). Dismiss them.

## 2026-10-17 — Search Console: product rich-result warnings reviewed
- **What:** Search Console shows 11 product items with *Missing field 'aggregateRating'* and *Missing field 'review'* (warnings, not errors).
- **Why:** star ratings need genuine per-product reviews. The site has none (placeholder reviews are switched off). Adding ratings without real reviews breaks Google's rules.
- **Decision:** no change for now. Don't validate. Next: collect real reviews (post-purchase email / review app), show them on product pages, then add `aggregateRating` + `review` markup.
- **Where:** Search Console → Shopping / Enhancements → Product snippets.

## 2026-10-17 — Search Console: "Crawled – currently not indexed" (1)
- **What:** the one URL is `https://www.quinthome.in/favicon.ico?favicon.…ico`, the browser-tab icon, not a page.
- **Decision:** no action. Icons are not meant to be indexed.

## 2026-10-17 — Search Console: "Page with redirect" (5) reviewed
- **What:** `http://quinthome.in/`, `https://quinthome.in/`, `http://www.quinthome.in/`, `https://www.quinthome.in/shop`, `https://quinthome.in/shop/shoreline`.
- **Check:** each traced live; all forward permanently (301/308) to the correct page (`https://www.quinthome.in/`, `/range`, `/range/shoreline`). Count already falling in the report (9 → 6 → 3 → 0).
- **Decision:** no action, don't validate. Two of them take two hops (Vercel adds https before www), which Google handles fine.

## 2026-10-17 — `/refunds` redirect made permanent
- **What:** `/refunds` → `/shipping` changed from temporary (307) to permanent (308).
- **Why:** audit #25.
- **Where:** `app/refunds/page.tsx`, commit `e2a18ad`.
- **Check:** live `/refunds` answers 308 → `/shipping`.

## 2026-10-17 — Sitemap submitted to Search Console
- **What:** `https://www.quinthome.in/sitemap.xml` submitted. Status **Success**, **32 pages discovered**.
- **Contents:** home, /range, 9 information pages, 17 products, 4 journal articles. Generated automatically from `lib/data/` (`app/sitemap.ts`).
- **Next:** request indexing for home, /range and key products; watch Indexing → Pages over the next 1–3 weeks.

## 2026-10-17 — Policy pages, bag and 404s no longer claim to be the homepage
- **What:** removed the site-wide default canonical. `/shipping`, `/privacy`, `/terms` now point to themselves; `/cart` is `noindex, follow`; 404s are `noindex` with no canonical.
- **Why:** audit #1 / plan T1 (critical). These pages were in the sitemap while their canonical said "homepage".
- **Where:** `app/layout.tsx`, `app/{shipping,privacy,terms,cart}/page.tsx`, commit `b17529a`.
- **Check:** live tags verified on /, /shipping, /privacy, /terms, /range/monolith, /journal, /cart and a 404.

## 2026-10-17 — Google Analytics 4 and verification tags added (off until IDs are set)
- **What:** GA4 tag plus shop events (`view_item`, `add_to_cart`, `begin_checkout`, `purchase`) sent from the same helpers as the Meta Pixel. Search Console / Bing verification meta tags from Vercel env vars. Status endpoint shows a `tracking` block.
- **Why:** plan T2 / T3, audit #2 / #3. Organic traffic and revenue were unmeasured.
- **Where:** `lib/analytics/ga4.ts`, `components/analytics/google-analytics.tsx`, `lib/analytics/pixel.ts`, `app/layout.tsx`, commit `4a19152`. Guides in `docs/seo/01–05`. Data script `marketing/seo/tools/seo_data.py`.
- **Next:** create the GA4 property, add `NEXT_PUBLIC_GA_ID` in Vercel and redeploy (see 02-google-analytics.md); set up read-only data access (04-data-access.md).

## 2026-10-17 — Checkout autofill labels
- **What:** every checkout field carries a "shipping …" autofill token, so browsers offer the customer's saved address in one tap. Email/phone/PIN open the right phone keyboards.
- **Why:** conversion from organic traffic (not a ranking change).
- **Where:** `components/checkout/checkout-form.tsx`, commit `9673ce4`.

## 2026-10-15 — SEO audit and 2-month plan delivered
- **What:** audit (40 issues, scored 48/100) and plan of action (15 Oct – 13 Dec 2026, tickets T1–T26).
- **Key findings:** canonical bug (#1), no GA4 (#2), Search Console unconfirmed (#3), broken B2B form (#4), slow mobile homepage, LCP 12.6 s (#5), no category pages (#6).
- **Where:** `marketing/seo/` (PDFs and sources).
- **Data gaps then:** no Search Console / GA4 access, Semrush out of API units, no PageSpeed field data.
