import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

/** Social cards: 1200×630, in each edition's own dialect. */
export const OG_SIZE = { width: 1200, height: 630 };

const dir = join(process.cwd(), "assets/og");

const cache = new Map<string, Promise<Buffer>>();
function file(name: string): Promise<Buffer> {
  if (!cache.has(name)) cache.set(name, readFile(join(dir, name)));
  return cache.get(name)!;
}

export async function dataUri(name: string): Promise<string> {
  const buf = await file(name);
  const type = name.endsWith(".png") ? "image/png" : "image/jpeg";
  return `data:${type};base64,${buf.toString("base64")}`;
}

type FontSpec = { name: string; data: Buffer; weight: 200 | 300 | 400 | 500 | 700 | 800; style: "normal" | "italic" };

export async function fonts(): Promise<FontSpec[]> {
  const [bricoCond, brico, fraIt, fra, pop, eco, salt] = await Promise.all([
    file("bricolage-800-cond.ttf"),
    file("bricolage-500.ttf"),
    file("fraunces-300-italic.ttf"),
    file("fraunces-300.ttf"),
    file("poppins-200.ttf"),
    file("economica-700.ttf"),
    file("rocksalt.ttf"),
  ]);
  return [
    { name: "BricolageCond", data: bricoCond, weight: 800, style: "normal" },
    { name: "Bricolage", data: brico, weight: 500, style: "normal" },
    { name: "Fraunces", data: fraIt, weight: 300, style: "italic" },
    { name: "Fraunces", data: fra, weight: 300, style: "normal" },
    { name: "Poppins", data: pop, weight: 200, style: "normal" },
    { name: "Economica", data: eco, weight: 700, style: "normal" },
    { name: "RockSalt", data: salt, weight: 400, style: "normal" },
  ];
}

/** Talk share images: Lars's 16:9 thumbnails at the size the meta tags promise. */
export const SHARE_SIZE = { width: 1280, height: 720 };

/**
 * A talk's share image, served from this host: Lars's own thumbnail, same
 * pixels, re-encoded as a 1280×720 JPEG. Some 2025 thumbnails are 3 MB PNGs;
 * scrapers time out on those (LinkedIn then caches "no image" for a week) and
 * WhatsApp drops previews over ~600 KB. A same-origin image is also one less
 * host for a scraper to trip on. If the thumbnail is missing or its host is
 * down, the edition card stands in, cut to the same size.
 */
export async function talkShareImage(thumbnail: string | null | undefined, fallback: () => Promise<Response>): Promise<Response> {
  let source: ArrayBuffer | null = null;
  if (thumbnail) {
    try {
      const res = await fetch(thumbnail, { signal: AbortSignal.timeout(8000) });
      if (res.ok) source = await res.arrayBuffer();
    } catch {
      // fall through to the edition card
    }
  }
  const fromThumbnail = source !== null;
  source ??= await (await fallback()).arrayBuffer();
  // Either way the result is what the meta tags promise: a 1280×720 JPEG.
  const jpeg = await sharp(Buffer.from(source))
    .resize(SHARE_SIZE.width, SHARE_SIZE.height, { fit: "cover" })
    .flatten({ background: "#000" })
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: {
      "content-type": "image/jpeg",
      // A stand-in card is cached briefly so the real thumbnail returns soon.
      "cache-control": fromThumbnail
        ? "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400"
        : "public, max-age=60, s-maxage=300",
    },
  });
}
