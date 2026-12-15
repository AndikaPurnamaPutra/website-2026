# 45 — Project page (/work/<slug>)

Figma: "Work - Design Showcase - Goobly - Finance Landing Page" 2577:8874 (10 Dec 2026).

## Decisions (user, 10 Dec 2026)

- Every kind (Case Study, Design Showcase, Live Sites) has a page. Cards on the Work page, the
  search results and "More <kind>" link to it (same tab). A live site opens from "Visit", which
  shows only when the project has a live address.
- Likes and Views are left out for now: Share and Visit only.
- The page body is written in the Studio as free blocks, in any order: Text, Image (text width
  670 or wide 1130), Tablet.

## Pieces

- `src/pages/work/[slug].astro`: one page per project in `workPage.projects`.
- `src/components/detail/`: `DetailHeader` (breadcrumbs, title, tags/tools, Share, Visit, card
  line, header picture), `DetailBlocks` (columns of text and text-width pictures 52 apart; each
  column, wide picture and tablet 100 apart), `DetailMore` (the Work page's endless drag row).
- `src/scss/pages/_detail.scss`; `src/js/detail-page.js` (Share, Like, the scroll menu at the right; the tablet is static,
  no longer moved by the scroll, user 15 Dec 2026).
- Studio (`studio/schemaTypes/project.js`): a "Page" tab with `tags`, `tools`, `headerImage`
  (the cover when empty) and `body` (the blocks).
- `scripts/cms.mjs`: the project's `detail` (block pictures to `cms/detail/<slug>/<n>.png`),
  `href: /work/<slug>`, `liveUrl`.
- `scripts/images.mjs`: block pictures are sized by width (2260 at most, never over WebP's
  16383 height), with 800 and 1400 copies, so long page screenshots stay sharp.
- Asset paths start at the root (`/assets/…`) so pages one folder down find them.
