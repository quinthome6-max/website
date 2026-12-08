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

/** iPhone Safari can't make a page element full screen, only a video. */
type IOSVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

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
  controls = "left",
}: {
  film: ProductFilm;
  active?: boolean;
  /** "contain" always shows the whole frame. Full screen always does. */
  fit?: "cover" | "contain";
  /** Bottom corner for the buttons. Left by default: the WhatsApp button
   *  sits over the bottom right of the screen. */
  controls?: "left" | "right";
}) {
  const box = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLVideoElement>(null);
  const [inView, setInView] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const playing = active && (inView || fullScreen);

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

  useEffect(() => {
    const change = () => setFullScreen(document.fullscreenElement === box.current);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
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

  // The frame goes full screen with its buttons. iPhones can only do that to
  // the video itself, in their own player (which has its own controls).
  const toggleFullScreen = () => {
    const v = ref.current as IOSVideo | null;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      return;
    }
    setPausedByVisitor(false);
    if (document.fullscreenEnabled && box.current?.requestFullscreen) {
      box.current.requestFullscreen().catch(() => {});
    } else if (v?.webkitEnterFullscreen) {
      v.play().catch(() => {});
      v.webkitEnterFullscreen();
    }
  };

  return (
    <div ref={box} className="absolute inset-0 bg-black">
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
          fit === "contain" || fullScreen ? "object-contain" : "object-cover"
        )}
      >
        <source src={film.src} type="video/mp4" />
      </video>
      <div
        className={cn(
          "absolute z-10 flex gap-2",
          fullScreen ? "bottom-6" : "bottom-4",
          controls === "left"
            ? fullScreen ? "left-6" : "left-4"
            : fullScreen ? "right-6" : "right-4"
        )}
      >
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
        <button
          type="button"
          onClick={toggleFullScreen}
          aria-label={fullScreen ? "Leave full screen" : "Watch full screen"}
          className={button}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="h-4 w-4"
          >
            {fullScreen ? (
              <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
            ) : (
              <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
            )}
          </svg>
        </button>
      </div>
    </div>
  );
}

/**
 * A landscape film on a black band across the page: the full width of a
 * phone, and on wider screens as large as fits under the header, the whole
 * frame always in view.
 */
export function FilmBand({ film }: { film: ProductFilm }) {
  return (
    <section className="bg-black md:py-6">
      <div className="relative mx-auto aspect-video w-full md:max-w-[calc((100svh_-_8rem)*16/9)]">
        <FilmPlayer film={film} fit="contain" />
      </div>
    </section>
  );
}
