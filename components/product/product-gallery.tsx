"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { photoAlt } from "@/lib/data/image-alts";
import { FilmPlayer } from "@/components/product/film-player";
import type { ProductFilm } from "@/lib/types";

/** A designed (non-photo) slide shown after the first image, e.g. a spec sheet. */
export interface GalleryCard {
  key: string;
  /** Short label shown in the thumbnail. */
  thumbLabel: string;
  /** Fills the main 4/5 stage. */
  content: ReactNode;
}

interface Props {
  images: string[];
  alt: string;
  /** Optional designed slides (shown after the first photo), each with a thumb. */
  cards?: GalleryCard[];
  /** Images shown after the cards, e.g. the key-features sheet. */
  after?: string[];
  /** A vertical film, the very last slide, shown whole on a black ground. */
  film?: ProductFilm;
}

type Slide =
  | { kind: "image"; key: string; src: string }
  | { kind: "card"; key: string; card: GalleryCard }
  | { kind: "film"; key: string; film: ProductFilm };

/**
 * Editorial gallery – vertically stacked thumbs on the left,
 * large image on the right (desktop). Stacks on mobile.
 * No carousels with dots – switch via small numbered thumbs.
 * The first photo leads; optional designed `cards` (e.g. a specifications
 * sheet) come straight after it, then the other photos, then any `after`
 * images, then the film.
 */
export function ProductGallery({ images, alt, cards = [], after = [], film }: Props) {
  const photo = (src: string) => ({ kind: "image" as const, key: src, src });
  const slides: Slide[] = [
    ...images.slice(0, 1).map(photo),
    ...cards.map((card) => ({ kind: "card" as const, key: card.key, card })),
    ...images.slice(1).map(photo),
    ...after.map(photo),
    ...(film ? [{ kind: "film" as const, key: film.src, film }] : []),
  ];
  const total = slides.length;
  const [active, setActive] = useState(0);
  const single = total <= 1;

  return (
    <div
      className={cn(
        "grid gap-4 md:max-w-[37rem]",
        !single && "md:grid-cols-[60px_1fr] md:gap-5"
      )}
    >
      {/* Thumbnails – vertical on desktop, horizontal scroll on mobile.
          Hidden when there's only one slide. */}
      {!single && (
        <div className="order-2 flex gap-3 overflow-x-auto md:order-1 md:flex-col md:gap-3">
          {slides.map((slide, i) => {
            const on = active === i;
            const select = () => setActive(i);
            return slide.kind === "image" ? (
              <button
                key={slide.key}
                type="button"
                onMouseEnter={select}
                onFocus={select}
                onClick={select}
                className={cn(
                  "relative aspect-[4/5] w-14 shrink-0 overflow-hidden border transition-all duration-500",
                  on
                    ? "border-[color:var(--color-charcoal)]"
                    : "border-transparent opacity-60 hover:opacity-100"
                )}
                aria-label={`View image ${i + 1} of ${total}`}
              >
                {/* The button's aria-label names it for screen readers; the
                    alt is for search engines, which flag empty ones. */}
                <Image src={slide.src} alt={photoAlt(slide.src, alt)} fill sizes="64px" className="object-cover" />
              </button>
            ) : slide.kind === "film" ? (
              <button
                key={slide.key}
                type="button"
                onMouseEnter={select}
                onFocus={select}
                onClick={select}
                className={cn(
                  "relative aspect-[4/5] w-14 shrink-0 overflow-hidden border bg-black transition-all duration-500",
                  on
                    ? "border-[color:var(--color-charcoal)]"
                    : "border-transparent opacity-60 hover:opacity-100"
                )}
                aria-label={`Play the film (${i + 1} of ${total})`}
              >
                <Image src={slide.film.poster} alt={slide.film.label} fill sizes="64px" className="object-cover" />
                <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="ml-0.5 h-4 w-4 text-[color:var(--color-white)]">
                    <path d="M7 4.5v15l12.5-7.5L7 4.5Z" />
                  </svg>
                </span>
              </button>
            ) : (
              <button
                key={slide.key}
                type="button"
                onMouseEnter={select}
                onFocus={select}
                onClick={select}
                className={cn(
                  "relative flex aspect-[4/5] w-14 shrink-0 items-center justify-center overflow-hidden border bg-[color:var(--color-stardust-soft)] px-1 text-center text-[0.56rem] uppercase leading-tight tracking-[0.12em] transition-all duration-500",
                  on
                    ? "border-[color:var(--color-charcoal)] text-[color:var(--color-charcoal)]"
                    : "border-transparent text-[color:var(--color-charcoal-soft)] hover:border-[color:var(--color-rule)] hover:text-[color:var(--color-charcoal)]"
                )}
                aria-label={`View ${slide.card.thumbLabel} (${i + 1} of ${total})`}
              >
                {slide.card.thumbLabel}
              </button>
            );
          })}
        </div>
      )}

      {/* Main stage */}
      {/* White ground: during the crossfade both slides are part-transparent,
          and a tinted ground showed through as a beige flash between photos. */}
      <div className="relative order-1 aspect-[4/5] overflow-hidden bg-[color:var(--color-white)] md:order-2">
        {slides.map((slide, i) => (
          <div
            key={slide.key}
            className={cn(
              "absolute inset-0 transition-opacity duration-[900ms] ease-[var(--ease-quint)]",
              active === i ? "opacity-100" : "pointer-events-none opacity-0"
            )}
          >
            {slide.kind === "image" ? (
              <Image
                src={slide.src}
                alt={photoAlt(slide.src, alt)}
                fill
                priority={i === 0}
                sizes="(min-width: 768px) 520px, 100vw"
                className="object-cover"
              />
            ) : slide.kind === "film" ? (
              <div className="absolute inset-0 bg-black">
                <FilmPlayer film={slide.film} active={active === i} fit="contain" controls="right" />
              </div>
            ) : (
              slide.card.content
            )}
          </div>
        ))}

        {/* Slide counter */}
        <div className="absolute bottom-5 left-5 text-[0.6rem] uppercase tracking-[0.32em] text-[color:var(--color-stardust)]/85 mix-blend-difference tabular-nums">
          {String(active + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </div>
      </div>
    </div>
  );
}
