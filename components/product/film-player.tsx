"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import type { ProductFilm } from "@/lib/types";

const REDUCE = "(prefers-reduced-motion: reduce)";
const watchReduce = (change: () => void) => {
  const mq = window.matchMedia(REDUCE);
  mq.addEventListener("change", change);
  return () => mq.removeEventListener("change", change);
};

const button =
  "flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--color-white)]/30 bg-black/35 text-[color:var(--color-white)]/85 backdrop-blur-sm transition-colors duration-300 hover:text-[color:var(--color-white)]";

/**
 * A product film, filling its (positioned) parent. Muted and looping, it
 * plays while it is `active` (the gallery passes whether its slide is
 * showing) and a good part of it is on screen. With preload="none" nothing
 * downloads until it first plays, so the page weighs what it did before.
 * Visitors who ask for less motion get the still and a play button.
 */
export function FilmPlayer({
  film,
  active = true,
  fit = "cover",
}: {
  film: ProductFilm;
  active?: boolean;
  /** "contain" shows the whole frame, e.g. a vertical film in a 4:5 slide. */
  fit?: "cover" | "contain";
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [inView, setInView] = useState(false);
  const playing = active && inView;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // isIntersecting stays true below the threshold, so read the ratio.
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.intersectionRatio >= 0.4),
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const reduceMotion = useSyncExternalStore(
    watchReduce,
    () => window.matchMedia(REDUCE).matches,
    () => false
  );
  // null until the visitor presses play or pause themselves.
  const [pausedByVisitor, setPausedByVisitor] = useState<boolean | null>(null);
  const paused = pausedByVisitor ?? reduceMotion;
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (playing && !paused) v.play().catch(() => {});
    else v.pause();
  }, [playing, paused]);

  // Sound has to start inside the tap itself, so the element is set here
  // rather than left to the effect.
  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    const v = ref.current;
    if (!v) return;
    v.muted = !next;
    if (next && playing) {
      setPausedByVisitor(false);
      v.play().catch(() => {});
    }
  };

  return (
    <>
      <video
        ref={ref}
        muted={!soundOn}
        loop
        playsInline
        preload="none"
        poster={film.poster}
        aria-label={film.label}
        className={cn(
          "absolute inset-0 h-full w-full",
          fit === "contain" ? "object-contain" : "object-cover"
        )}
      >
        <source src={film.src} type="video/mp4" />
      </video>
      <div className="absolute bottom-4 right-4 z-10 flex gap-2">
        <button
          type="button"
          onClick={() => setPausedByVisitor(!paused)}
          aria-label={paused ? "Play the film" : "Pause the film"}
          className={button}
        >
          {paused ? (
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="ml-0.5 h-3.5 w-3.5">
              <path d="M7 4.5v15l12.5-7.5L7 4.5Z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-3.5 w-3.5">
              <path d="M6.5 4.5h3.5v15H6.5zM14 4.5h3.5v15H14z" />
            </svg>
          )}
        </button>
        <button
          type="button"
          onClick={toggleSound}
          aria-label={soundOn ? "Mute the film" : "Turn the film's sound on"}
          className={button}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="h-[17px] w-[17px]"
          >
            <path d="M11 5 6 9H2v6h4l5 4V5Z" />
            {soundOn ? (
              <>
                <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                <path d="M18.5 5.5a9 9 0 0 1 0 13" />
              </>
            ) : (
              <>
                <path d="m23 9-6 6" />
                <path d="m17 9 6 6" />
              </>
            )}
          </svg>
        </button>
      </div>
    </>
  );
}

/** A landscape film in its own 16:9 frame, playing while it is on screen. */
export function InViewFilm({ film, className }: { film: ProductFilm; className?: string }) {
  return (
    <div className={cn("relative aspect-video overflow-hidden bg-black", className)}>
      <FilmPlayer film={film} />
    </div>
  );
}
