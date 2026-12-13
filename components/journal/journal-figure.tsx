import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import IMAGE_SIZES from "@/lib/data/image-sizes.json";

const SIZES: Record<string, number[] | undefined> = IMAGE_SIZES;

/** The tallest a photo is shown, so a portrait one never runs past a screen. */
const MAX_HEIGHT = "min(80vh, 760px)";

/**
 * A journal photo at its own shape. Every one used to be forced into a single
 * frame (16:9 for the cover, 3:2 in the text), which cut 45–65% off the
 * portrait product shots: a Monolith with no top, a candle with no lid.
 *
 * The width and height come from lib/data/image-sizes.json (written by
 * scripts/image-sizes.mjs), so the space is reserved before the photo loads.
 * A tall photo is capped at MAX_HEIGHT and narrows to keep its shape, centred,
 * with the caption the same width. A photo missing from the list still shows
 * whole, only without the reserved space.
 */
export function JournalFigure({
  src,
  alt,
  sizes,
  caption,
  priority,
  className,
}: {
  src: string;
  alt: string;
  sizes: string;
  caption?: ReactNode;
  priority?: boolean;
  className?: string;
}) {
  const size = SIZES[src.split("?")[0]];
  const frame = "relative overflow-hidden bg-[color:var(--color-aerial-soft)]";

  if (!size) {
    return (
      <figure className={className}>
        <div className={frame}>
          <Image
            src={src}
            alt={alt}
            width={0}
            height={0}
            sizes={sizes}
            priority={priority}
            style={{ width: "100%", height: "auto" }}
          />
        </div>
        {caption}
      </figure>
    );
  }

  const [w, h] = size;
  return (
    <figure
      className={cn("mx-auto", className)}
      style={{ maxWidth: `calc(${MAX_HEIGHT} * ${(w / h).toFixed(4)})` }}
    >
      <div className={frame} style={{ aspectRatio: `${w} / ${h}` }}>
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
      </div>
      {caption}
    </figure>
  );
}
