# 45 — Project page (/work/<slug>)

Figma: "Work - Design Showcase - Goobly - Finance Landing Page" 2577:8874 (10 Dec 2026).

## Decisions (user, 10 Dec 2026)

- Every kind (Case Study, Design Showcase, Live Sites) has a page. Cards on the Work page, the
  search results and "More <kind>" link to it (same tab). A live site opens from "Visit", which
  shows only when the project has a live address.
- Likes and Views are left out for now: Share and Visit only.
- The page body is written in the Studio as free blocks, in any order: Text, Image (text width
  670 or wide 1130), Tablet, Laptop (22 Dec 2026).

## Pieces

- `src/pages/work/[slug].astro`: one page per project in `workPage.projects`.
- `src/components/detail/`: `DetailHeader` (breadcrumbs, title, tags/tools, Share, Visit, card
  line, header picture), `DetailBlocks` (columns of text and text-width pictures 52 apart; each
  column, wide picture, tablet and laptop 100 apart), `DetailMore` (the Work page's endless drag row).
- `src/scss/pages/_detail.scss`; `src/js/detail-page.js` (Share, Like, the scroll menu at the right; the tablet is static,
  no longer moved by the scroll, user 15 Dec 2026).
- Studio (`studio/schemaTypes/project.js`): a "Page" tab with `tags`, `tools`, `headerImage`
  (the cover when empty) and `body` (the blocks).
- `scripts/cms.mjs`: the project's `detail` (block pictures to `cms/detail/<slug>/<n>.png`),
  `href: /work/<slug>`, `liveUrl`.
- `scripts/images.mjs`: block pictures are sized by width (2260 at most, never over WebP's
  16383 height), with 800 and 1400 copies, so long page screenshots stay sharp.
- Asset paths start at the root (`/assets/…`) so pages one folder down find them.

## Four more pages (22 Dec 2026)

Figma: Sustain 2691:978, GlowDént 2789:1183, CreaMate.ai 2779:3367, Ela De Pure 2792:5957 (Goobly
is now 2683:905: the same page, Share a link icon, 2779:3362).

- Imported by `studio/scripts/seed-detail-pages.mjs` (2x exports from Figma). Sustain existed (Live
  Sites); GlowDént, CreaMate.ai and Ela De Pure are new Design Showcase projects (user), last in the
  Studio's order, UI/UX · Landing Page, their header picture as the cover, published 22 Dec 2026.
- Two of Sustain's texts in Figma were Goobly's (the "Wealth" tag, the Full Preview text): "Wellness"
  and a new Full Preview text instead (user, 22 Dec 2026).
- **Laptop block** (`detailLaptop`, Figma 2779:3110, user: a block, not a flat picture): the sofa
  photo is the site's (`src/assets/images/detail/laptop.jpg`), the screen is the Studio's picture
  (its top, 1440 × 931), drawn flat and tilted onto the photo's screen with `matrix3d`. The corners
  were read from Figma's tilted screen picture; `--laptop-scale` (block width / 1440) is set by
  `src/js/detail-page.js`. The scroll menu turns dark over it, as over the tablet.
- Header: titles wrap at 814 with a line height of 1.2 (was 715 for Sustain's one line; Staybil's,
  814, is the longest one line, 2797:2856; GlowDént's and CreaMate.ai's two lines still break as in
  Figma).

## Five more pages (22 Dec 2026, later)

Figma: Hermo 2792:6839, Staybil 2797:2846, Continental 2797:5719, Statement. 2800:9861, Aethere
2800:11652. Only the existing blocks (text, a picture at text width, the full landing page).

- Same import script, now run per project: `seed-detail-pages.mjs <folder> hermo staybil …`.
- Hermo and Staybil are new Design Showcase projects (user), last in the Studio's order, set up as
  the three before. Continental, Statement. and Aethere existed (Live Sites, empty tags and page);
  their titles are kept.
- Hermo's first picture comes after The Challenge, as in Figma.

## Four more pages (22 Dec 2026, last)

Figma: Silence 2800:13836, ECHO 2802:14859, Elevd.AI 2802:16996, Auralink 2803:31217.

- Silence, Elevd.AI and Auralink are new Design Showcase projects (user), set up as the ones before.
  ECHO is the page of the existing "Wellness E-commerce Website Design" project (its title kept).
- Leftovers of copied frames in Figma, replaced (user, 22 Dec 2026): Silence's Challenge text
  (Figma had Aethere's) is a new text; ECHO's tags are Wellness, E-Commerce, Landing Page and
  Elevd.AI's AI, Smart Home, Landing Page.
- **Window-wide picture**: a third width for the picture block, "Selebar layar (1440)" (`full`), for
  the MacBook mockups (Silence 2802:14850, Elevd.AI 2802:28854), exported whole from Figma
  (1440 × 1080). As wide as the window, square corners; like the laptop, the top bar hides while it
  passes and the scroll menu turns dark over it (`data-detail-full`).
- Auralink's title wraps to two lines, as in Figma.

## Five more pages (22 Dec 2026, fourth)

Figma: Le Friance 2802:26183, Kindsight 2802:24359, Finora 2802:23315, Papersky 2802:22394, M@KA
2802:21952. All five are new Design Showcase projects (user), set up as the ones before.

- Papersky's website is a project of its own (`papersky-website`): the existing `papersky` is the
  UI components dashboard (user, 22 Dec 2026).
- Leftovers of copied frames in Figma, replaced with new texts (user, 22 Dec 2026): Finora's Full
  Preview (Figma had Papersky's) and M@KA's Challenge and Approach (Figma had a subscription
  tracker's). Le Friance's title is "Website Design" (Figma: "Webiste design").
- Finora and Papersky use the window-wide picture for their MacBook mockups (2802:23458,
  2802:22664). Finora's title fits one line at 814 (Figma breaks it before "Full Clarity").

## Two more pages (22 Dec 2026, fifth)

Figma: SpendIQ 2802:18599, The Lost Youth 2802:18258. Both new Design Showcase projects (user);
their texts are Figma's as they are (M@KA's old Challenge and Approach turned out to be SpendIQ's).
The Lost Youth's MacBook mockup (2802:18382) is a window-wide picture.

- The Lost Youth's title is one line in Figma (872 wide), two at the 814 limit. Raising the limit
  to 872 would also put Auralink's, Le Friance's, M@KA's and SpendIQ's titles on one line (two in
  Figma), measured at 1440 on 22 Dec 2026; kept at 814 (user, 22 Dec 2026).

## Sharper pictures (22 Dec 2026)

The user saw the project pictures blurred. Three causes, all fixed:

- **Long landing pages.** Sanity's image CDN never serves more than 8192px on a side, not even the original, so a 2260 × 12950 screenshot came back 1430 × 8192 and was stretched on the page. scripts/cms.mjs now fetches such a picture in strips (`rect=`, 8000 tall, full size) and joins them with sharp. All 19 long screenshots are now 2260 wide.
- **Window-wide pictures and the laptop scene** were cut to 2260 wide; scripts/images.mjs now keeps up to 2880 (a 1440 screen ×2).
- **The header picture** was cut to 2000 (IMAGE_MAX); it is now kept up to 2260 and has a 1400 copy in its srcset.

The srcset in DetailBlocks.astro now names each copy by its real width, so the browser picks the sharp one.
