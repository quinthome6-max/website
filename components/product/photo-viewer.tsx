"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

/** How far a tap zooms in, and the most a pinch may. */
const TAP_ZOOM = 2.5;
const MAX_ZOOM = 4;

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Full-screen photo viewer, opened by tapping a photo in the product gallery.
 * Swipe (or the arrows / arrow keys) between photos; tap to zoom in where you
 * tapped and tap again to zoom out; pinch to zoom on a phone. Escape or the
 * close button returns to the page, at the photo last looked at.
 *
 * Rendered into <body>: the gallery sits inside a FadeUp, whose transform
 * would otherwise pin this "fixed" layer to the gallery rather than the screen.
 */
export function PhotoViewer({
  photos,
  start,
  onClose,
}: {
  photos: { src: string; alt: string }[];
  start: number;
  /** Called with the photo on screen when the viewer closes. */
  onClose: (index: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState(start);
  const [zoomed, setZoomed] = useState(false);

  // Open on the photo that was tapped, without animating there.
  useLayoutEffect(() => {
    const track = trackRef.current;
    if (track) track.scrollLeft = start * track.clientWidth;
  }, [start]);

  // The page underneath stays put while the viewer is open; focus goes to
  // Close and back to the photo afterwards.
  useEffect(() => {
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      root.style.overflow = before;
      opener?.focus({ preventScroll: true });
    };
  }, []);

  const go = useCallback(
    (i: number) => {
      const track = trackRef.current;
      if (!track) return;
      const to = Math.max(0, Math.min(photos.length - 1, i));
      track.scrollTo({ left: to * track.clientWidth, behavior: "smooth" });
    },
    [photos.length]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose(index);
      else if (e.key === "ArrowRight") go(index + 1);
      else if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, go, onClose]);

  const many = photos.length > 1;
  const arrow =
    "absolute top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-[color:var(--color-white)]/85 text-[1.1rem] text-[color:var(--color-charcoal)] shadow-[0_6px_20px_-8px_rgba(58,53,50,0.45)] transition-opacity hover:bg-[color:var(--color-white)] disabled:pointer-events-none disabled:opacity-0 md:flex";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Product photos"
      className="fixed inset-0 z-[200] flex flex-col bg-[color:var(--color-white)]"
    >
      <div className="flex h-14 shrink-0 items-center justify-between gap-4 pl-5 pr-2 md:pl-8 md:pr-5">
        <span className="text-[0.62rem] uppercase tracking-[0.32em] tabular-nums text-[color:var(--color-charcoal-soft)]">
          {pad(index + 1)} / {pad(photos.length)}
        </span>
        <span className="truncate text-[0.58rem] uppercase tracking-[0.24em] text-[color:var(--color-charcoal-soft)]/80">
          <span className="pointer-fine:hidden">{zoomed ? "Tap to zoom out" : "Tap or pinch to zoom"}</span>
          <span className="hidden pointer-fine:inline">{zoomed ? "Click to zoom out" : "Click to zoom"}</span>
        </span>
        <button
          ref={closeRef}
          type="button"
          onClick={() => onClose(index)}
          aria-label="Close photos"
          className="flex h-11 w-11 shrink-0 items-center justify-center text-[color:var(--color-charcoal)]"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true" className="h-6 w-6">
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
      </div>

      <div className="relative min-h-0 flex-1">
        <div
          ref={trackRef}
          onScroll={(e) => {
            const t = e.currentTarget;
            setIndex(Math.round(t.scrollLeft / Math.max(1, t.clientWidth)));
          }}
          // While a photo is zoomed, a swipe pans it rather than leaving it.
          className={cn(
            "absolute inset-0 flex snap-x snap-mandatory overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            zoomed ? "overflow-hidden" : "overflow-x-auto"
          )}
        >
          {photos.map((p, i) => (
            <ZoomPane key={p.src} src={p.src} alt={p.alt} active={i === index} onZoomChange={setZoomed} />
          ))}
        </div>

        {many && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              disabled={index === 0}
              onClick={() => go(index - 1)}
              className={cn(arrow, "left-6")}
            >
              ←
            </button>
            <button
              type="button"
              aria-label="Next photo"
              disabled={index === photos.length - 1}
              onClick={() => go(index + 1)}
              className={cn(arrow, "right-6")}
            >
              →
            </button>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}

/**
 * One photo, zoomable. Zoom is done by making the photo's box larger than the
 * screen and letting the browser scroll it, so panning a zoomed photo is the
 * phone's own smooth scrolling. Each zoom step keeps the point under the
 * finger (or the pinch's midpoint) where it was.
 */
function ZoomPane({
  src,
  alt,
  active,
  onZoomChange,
}: {
  src: string;
  alt: string;
  active: boolean;
  onZoomChange: (zoomed: boolean) => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const scaleRef = useRef(1);
  const [scale, setScale] = useState(1);

  /** Zoom to `next`, holding the point at (cx, cy) in the box still. */
  const apply = useCallback((next: number, cx: number, cy: number) => {
    const box = boxRef.current;
    const inner = innerRef.current;
    if (!box || !inner) return;
    const s = Math.min(MAX_ZOOM, Math.max(1, next));
    const prev = scaleRef.current;
    const px = (box.scrollLeft + cx) / prev;
    const py = (box.scrollTop + cy) / prev;
    inner.style.width = `${s * 100}%`;
    inner.style.height = `${s * 100}%`;
    box.scrollLeft = px * s - cx;
    box.scrollTop = py * s - cy;
    scaleRef.current = s;
  }, []);

  // Applied once a gesture ends, not on every frame of a pinch.
  const commit = useCallback(() => {
    const s = scaleRef.current;
    setScale(s);
    onZoomChange(s > 1);
  }, [onZoomChange]);

  // Swiped away from: back to the whole photo.
  useEffect(() => {
    if (!active && scaleRef.current !== 1) {
      apply(1, 0, 0);
      commit();
    }
  }, [active, apply, commit]);

  // Pinch. Listeners are attached by hand because React's touch listeners are
  // passive and could not stop the browser zooming the whole page instead.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    let startDist = 0;
    let startScale = 1;
    const dist = (t: TouchList) =>
      Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const onStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        startDist = dist(e.touches) || 1;
        startScale = scaleRef.current;
      }
    };
    const onMove = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !startDist) return;
      e.preventDefault();
      const r = box.getBoundingClientRect();
      const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left;
      const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top;
      apply((startScale * dist(e.touches)) / startDist, cx, cy);
    };
    const onEnd = (e: TouchEvent) => {
      if (startDist && e.touches.length < 2) {
        startDist = 0;
        commit();
      }
    };
    // Safari's own pinch-to-zoom-the-page gesture.
    const block = (e: Event) => e.preventDefault();
    box.addEventListener("touchstart", onStart, { passive: true });
    box.addEventListener("touchmove", onMove, { passive: false });
    box.addEventListener("touchend", onEnd);
    box.addEventListener("touchcancel", onEnd);
    box.addEventListener("gesturestart", block);
    box.addEventListener("gesturechange", block);
    return () => {
      box.removeEventListener("touchstart", onStart);
      box.removeEventListener("touchmove", onMove);
      box.removeEventListener("touchend", onEnd);
      box.removeEventListener("touchcancel", onEnd);
      box.removeEventListener("gesturestart", block);
      box.removeEventListener("gesturechange", block);
    };
  }, [apply, commit]);

  const zoomed = scale > 1;
  return (
    <div
      ref={boxRef}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        apply(scaleRef.current > 1 ? 1 : TAP_ZOOM, e.clientX - r.left, e.clientY - r.top);
        commit();
      }}
      className={cn(
        "relative h-full w-full shrink-0 snap-center [scrollbar-width:none] [touch-action:pan-x_pan-y] [&::-webkit-scrollbar]:hidden",
        zoomed ? "cursor-zoom-out overflow-auto" : "cursor-zoom-in overflow-hidden"
      )}
    >
      <div ref={innerRef} className="relative h-full w-full">
        <Image
          src={src}
          alt={alt}
          fill
          quality={90}
          // A sharper file once zoomed in.
          sizes={zoomed ? "300vw" : "100vw"}
          className="select-none object-contain"
          draggable={false}
        />
      </div>
    </div>
  );
}
