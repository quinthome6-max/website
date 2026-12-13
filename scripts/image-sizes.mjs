// Writes lib/data/image-sizes.json: the width and height of every image under
// public/images, keyed by its URL path ("/images/vibe/vibe-03.webp").
//
// Journal pages read it to show each photo at its own shape, with the space
// reserved before it loads (no jump), instead of forcing every photo into one
// frame and cutting off whatever doesn't fit. An image missing from the list
// still shows uncropped, just without the reserved space.
//
// Run after adding or replacing images:  node scripts/image-sizes.mjs

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const PUBLIC = path.join(ROOT, "public");
const OUT = path.join(ROOT, "lib", "data", "image-sizes.json");
const EXT = /\.(webp|jpe?g|png|avif)$/i;

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (EXT.test(e.name)) yield p;
  }
}

const sizes = {};
for (const file of walk(path.join(PUBLIC, "images"))) {
  const { width, height, orientation } = await sharp(file).metadata();
  if (!width || !height) continue;
  // EXIF orientations 5-8 are rotated a quarter turn: the shown shape is swapped.
  const turned = orientation && orientation >= 5;
  const key = "/" + path.relative(PUBLIC, file).split(path.sep).join("/");
  sizes[key] = turned ? [height, width] : [width, height];
}

const sorted = Object.fromEntries(Object.entries(sizes).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(OUT, JSON.stringify(sorted, null, 0).replace(/\],"/g, '],\n"') + "\n");
console.log(`${Object.keys(sorted).length} images → ${path.relative(ROOT, OUT)}`);
