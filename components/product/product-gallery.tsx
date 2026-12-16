"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { photoAlt } from "@/lib/data/image-alts";
import { FilmPlayer } from "@/components/product/film-player";
import { PhotoViewer } from "@/components/product/photo-viewer";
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
 * large image on the right (desktop). Stacks on mobile, where the large image
 * also swipes from one slide to the next.
 * No carousels with dots – switch via small numbered thumbs.
 * Tapping a photo opens it full screen to zoom (photo-viewer.tsx): Clarity
 * counted ~200 taps on the main Loom photo that did nothing (10–12 Dec 2026).
 * The first photo leads; optional designed `cards` (e.g. a specifications
 * sheet) come straight after it, then the other photos, then any `after`
 * images, then the film.
 *
 * Product pages only: the photos move on by themselves, one every SLIDE_MS,
 * while nobody is looking closely — the cursor over the gallery (or keyboard
 * focus in it) holds the current photo, and on phones a finger on it does, for
 * TOUCH_REST_MS after it lifts. Only photos take part: the designed cards are
 * passed over, and a chosen film is never moved away from. Nothing moves while
 * the gallery is out of sight, the full-screen viewer is open, or the device
 * asks for reduced motion.
 */
const SLIDE_MS = 5000;
const TOUCH_REST_MS = 5000;

/** Guide slides carry small print, which the default quality (75) smudges. */
const photoQuality = (src: string) => (src.includes("-guide-") ? 90 : undefined);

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
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // Phones: after a swipe, keep the matching thumb in sight in its row.
  useEffect(() => {
    const row = thumbsRef.current;
    const thumb = row?.children[active] as HTMLElement | undefined;
    if (!row || !thumb || row.scrollWidth <= row.clientWidth + 1) return;
    const left = thumb.offsetLeft;
    const right = left + thumb.offsetWidth;
    if (left < row.scrollLeft || right > row.scrollLeft + row.clientWidth) {
      row.scrollTo({ left: left - (row.clientWidth - thumb.offsetWidth) / 2, behavior: "smooth" });
    }
  }, [active]);

  // Only photos open in the viewer, not the designed cards or the film.
  const photoSlides = slides.flatMap((s, i) => (s.kind === "image" ? [{ i, src: s.src }] : []));
  const photos = photoSlides.map((p) => ({ src: p.src, alt: photoAlt(p.src, alt) }));
  const [viewing, setViewing] = useState<number | null>(null);
  const openViewer = (slide: number) => {
    const at = photoSlides.findIndex((p) => p.i === slide);
    if (at >= 0) setViewing(at);
  };

  const select = (i: number) => {
    setActive(i);
    // On a phone the stage is a swipe track: bring the chosen slide into view.
    // On desktop the slides are stacked and simply crossfade.
    const track = trackRef.current;
    if (track && track.scrollWidth > track.clientWidth + 1) {
      track.scrollTo({ left: i * track.clientWidth, behavior: "smooth" });
    }
  };

  // The slideshow: what holds it, and the photo it moves to next.
  const photoAt = slides.flatMap((s, i) => (s.kind === "image" ? [i] : []));
  const nextPhoto = photoAt.find((i) => i > active) ?? photoAt[0];
  const [hovered, setHovered] = useState(false);
  const [keyFocus, setKeyFocus] = useState(false);
  const [touching, setTouching] = useState(false);
  const [inView, setInView] = useState(false);
  const touchRest = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (touchRest.current) clearTimeout(touchRest.current);
  }, []);
  useEffect(() => {
    const el = rootRef.current;
    if (!el || photoAt.length < 2) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [photoAt.length]);
  const held =
    hovered || keyFocus || touching || viewing !== null || slides[active]?.kind === "film";
  useEffect(() => {
    if (photoAt.length < 2 || held || !inView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => select(nextPhoto), SLIDE_MS);
    return () => clearTimeout(t);
  }, [active, held, inView, nextPhoto, photoAt.length]);

  return (
    <div
      ref={rootRef}
      onPointerEnter={(e) => {
        if (e.pointerType !== "touch") setHovered(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "touch") setHovered(false);
      }}
      onTouchStart={() => {
        if (touchRest.current) clearTimeout(touchRest.current);
        setTouching(true);
      }}
      onTouchEnd={() => {
        if (touchRest.current) clearTimeout(touchRest.current);
        touchRest.current = setTimeout(() => setTouching(false), TOUCH_REST_MS);
      }}
      onFocus={(e) => setKeyFocus(e.target.matches(":focus-visible"))}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setKeyFocus(false);
      }}
      className={cn(
        "grid gap-4 md:max-w-[37rem]",
        !single && "md:grid-cols-[60px_1fr] md:gap-5"
      )}
    >
      {/* Thumbnails – vertical on desktop, horizontal scroll on mobile.
          Hidden when there's only one slide. */}
      {!single && (
        <div ref={thumbsRef} className="relative order-2 flex gap-3 overflow-x-auto md:order-1 md:flex-col md:gap-3">
          {slides.map((slide, i) => {
            const on = active === i;
            const pick = () => select(i);
            return slide.kind === "image" ? (
              <button
                key={slide.key}
                type="button"
                onMouseEnter={pick}
                onFocus={pick}
                onClick={pick}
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
                onMouseEnter={pick}
                onFocus={pick}
                onClick={pick}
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
                onMouseEnter={pick}
                onFocus={pick}
                onClick={pick}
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
          and a tinted ground showed through as a beige flash between photos.
          Phones: the slides sit side by side in a snap-scrolling track, so a
          swipe moves to the next. Desktop: stacked, and they crossfade. */}
      <div className="relative order-1 aspect-[4/5] overflow-hidden bg-[color:var(--color-white)] md:order-2">
        <div
          ref={trackRef}
          onScroll={(e) => {
            const t = e.currentTarget;
            if (t.scrollWidth <= t.clientWidth + 1) return;
            const i = Math.round(t.scrollLeft / t.clientWidth);
            setActive((a) => (a === i ? a : i));
          }}
          className="absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:block md:overflow-hidden"
        >
          {slides.map((slide, i) => (
            <div
              key={slide.key}
              className={cn(
                "relative h-full w-full shrink-0 snap-start snap-always md:absolute md:inset-0 md:transition-opacity md:duration-[900ms] md:ease-[var(--ease-quint)]",
                active === i ? "md:opacity-100" : "md:pointer-events-none md:opacity-0"
              )}
            >
              {slide.kind === "image" ? (
                <button
                  type="button"
                  onClick={() => openViewer(i)}
                  aria-label={`Enlarge image ${i + 1} of ${total}`}
                  className="absolute inset-0 block cursor-zoom-in"
                >
                  <Image
                    src={slide.src}
                    alt={photoAlt(slide.src, alt)}
                    fill
                    priority={i === 0}
                    loading={i !== 0 && i === nextPhoto ? "eager" : undefined}
                    sizes="(min-width: 768px) 520px, 100vw"
                    quality={photoQuality(slide.src)}
                    className="object-cover"
                  />
                </button>
              ) : slide.kind === "film" ? (
                <div className="absolute inset-0 bg-black">
                  <FilmPlayer film={slide.film} active={active === i} fit="contain" controls="right" />
                </div>
              ) : (
                slide.card.content
              )}
            </div>
          ))}
        </div>

        {/* Slide counter */}
        <div className="pointer-events-none absolute bottom-5 left-5 text-[0.6rem] uppercase tracking-[0.32em] text-[color:var(--color-stardust)]/85 mix-blend-difference tabular-nums">
          {String(active + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </div>

        {/* A quiet sign that the photo opens larger. */}
        {slides[active]?.kind === "image" && (
          <button
            type="button"
            onClick={() => openViewer(active)}
            aria-label="View full screen"
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-[color:var(--color-white)]/80 text-[color:var(--color-charcoal)] backdrop-blur transition-colors hover:bg-[color:var(--color-white)]"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className="h-4 w-4">
              <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />
            </svg>
          </button>
        )}
      </div>

      {viewing !== null && (
        <PhotoViewer
          photos={photos}
          start={viewing}
          onClose={(at) => {
            setViewing(null);
            // The viewer covered the page, so the cursor's way out of the
            // gallery was never seen; the next move over it counts again.
            setHovered(false);
            const slide = photoSlides[at]?.i;
            if (slide !== undefined) select(slide);
          }}
        />
      )}
    </div>
  );
}
