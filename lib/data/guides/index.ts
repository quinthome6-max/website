// Guides written against the 16 Nov 2026 keyword shortlist
// (marketing/seo/keywords/quint-home-keyword-shortlist.csv). One file each.
import type { JournalPost } from "../../types";
import { post as firstRain } from "./first-rain-smell-at-home";
import { post as bedroom } from "./diffuser-for-bedroom";
import { post as candleCompare } from "./diffuser-vs-candle-vs-agarbatti";
import { post as corporate } from "./corporate-gifts-india";
import { post as safety } from "./are-diffusers-safe-for-pets-and-babies";
import { post as homeSmell } from "./how-to-make-your-home-smell-good";
import { post as temple } from "./how-to-make-your-house-smell-like-a-temple";
import { post as bathroom } from "./best-diffuser-for-bathroom";
import { post as anniversary } from "./anniversary-gifts-for-couples";

export const keywordGuides: JournalPost[] = [
  firstRain,
  bedroom,
  candleCompare,
  corporate,
  safety,
  homeSmell,
  // From Search Console, 10 Dec 2026.
  anniversary,
  bathroom,
  temple,
];
