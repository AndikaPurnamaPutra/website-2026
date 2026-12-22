// Pictures for the site (AGENTS.md §15), run before `astro dev` and
// `astro build`: every file in src/assets/images is written to
// public/assets/images at the same path. JPG/PNG are converted to WebP, at
// most IMAGE_MAX px on their longer side (the largest any picture is shown,
// at 2× on a 1440 screen); the templates use the .webp. The originals are
// copied too (a few PNGs are used as they are: the link preview and touch
// icon, the Good at Numbers mark, two small avatars). Other files (SVG, MP4)
// are copied as they are. A file already up to date is skipped.
import { glob, mkdir, copyFile, stat } from "node:fs/promises";
import { dirname, relative } from "node:path";
import sharp from "sharp";

const SRC = "src/assets/images";
const OUT = "public/assets/images";
const IMAGE_MAX = 2000;
// Smaller copies for srcset (name-<width>.webp), where a large picture is
// shown much smaller on phones (Lighthouse, 12 Nov 2026).
const IMAGE_WIDTHS = {
  "about/team.jpg": [800, 1400],
  // Services pictures: below, with the CMS ones (imageWidths).
};
// Pictures that Figma stretches into a box of another shape (no
// object-fit): written in that shape, so the browser has nothing to stretch
// (the same look). The coin: 1024 × 576 into 448 × 420.
// CMS pictures (scripts/cms.mjs): the same as the Services pictures above;
// the Work page collage cards are at most ~630px wide (2560 screens), so
// they use the 800 copy only; project covers get one too for the Work page's
// smaller cards (srcset).
// Lighthouse (26 Nov 2026) found pictures loaded far larger than shown:
// Services (≈71% of a desktop screen) get a 1400 copy too; the About
// gallery 800 and 1400; the Work menu's thumbnails (menu/, work/, ≈15%)
// an 800.
const imageWidths = (name) =>
  IMAGE_WIDTHS[name] ??
  (/^(cms\/)?services\/[^/]+(?<!-poster)\.(jpe?g|png)$/i.test(name)
    ? [800, 1400]
    : /^(about\/gallery-\d+|selected\/[^/]+|cms\/work\/[^/]+-header)\.(jpe?g|png)$/i.test(name)
      ? [800, 1400]
      : /^(cms\/(work-page\/collage-\d+|work\/[^/]+)|work\/[^/]+|menu\/[^/]+)\.(jpe?g|png)$/i.test(name)
        ? [800]
        : /^cms\/detail\/|^detail\//i.test(name)
          ? [800, 1400]
          : []);
// Project detail pictures (/work/<slug>, 10 Dec 2026) may be whole page
// screenshots, far taller than wide: sized by their width (the widest box is
// 1130 on a 1440 screen, ×2), not their longer side, and never taller than
// WebP allows. 2880 (a 1440 screen ×2) for the window-wide pictures and the
// laptop scene (22 Dec 2026; was 2260, soft on a retina screen); the others
// are no wider than 2260 to begin with.
const DETAIL_WIDTH = 2880;
const WEBP_MAX = 16383;
const detailSize = async (file) => {
  const { width, height } = await sharp(file).metadata();
  return { width: Math.min(DETAIL_WIDTH, width, Math.floor((WEBP_MAX * width) / height)) };
};
const IMAGE_STRETCH = { "hero/coin.png": [1024, 960] };
// The project page's large picture (cms/work/<name>-header) is shown 1130
// wide on a 1440 screen: up to 2260 (×2), not IMAGE_MAX (22 Dec 2026).
const HEADER = /^cms\/work\/[^/]+-header\.png$/i;
const HEADER_MAX = 2260;

const newer = async (from, to) => {
  try {
    return (await stat(from)).mtimeMs > (await stat(to)).mtimeMs;
  } catch {
    return true;
  }
};

let written = 0;
for await (const file of glob(`${SRC}/**/*.*`)) {
  const name = relative(SRC, file);
  const out = `${OUT}/${name}`;
  await mkdir(dirname(out), { recursive: true });
  if (await newer(file, out)) {
    await copyFile(file, out);
    written++;
  }
  if (!/\.(jpe?g|png)$/i.test(name) || name.startsWith("meta/")) continue;
  const webp = out.replace(/\.(jpe?g|png)$/i, ".webp");
  if (await newer(file, webp)) {
    const stretch = IMAGE_STRETCH[name];
    const detail = /^cms\/detail\/|^detail\//i.test(name);
    await sharp(file, { limitInputPixels: false })
      .resize(
        stretch
          ? { width: stretch[0], height: stretch[1], fit: "fill" }
          : detail
            ? await detailSize(file)
            : HEADER.test(name)
              ? { width: HEADER_MAX, height: HEADER_MAX, fit: "inside", withoutEnlargement: true }
              : { width: IMAGE_MAX, height: IMAGE_MAX, fit: "inside", withoutEnlargement: true },
      )
      .webp({ quality: 80 })
      .toFile(webp);
    written++;
  }
  // Each smaller copy on its own, so one added later for a picture already
  // converted is still made.
  for (const width of imageWidths(name)) {
    const copy = webp.replace(/\.webp$/, `-${width}.webp`);
    if (!(await newer(file, copy))) continue;
    await sharp(file, { limitInputPixels: false }).resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toFile(copy);
    written++;
  }
}
console.log(`images: ${written} written`);
