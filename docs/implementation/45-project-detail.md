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

## Picture viewer (22 Dec 2026)

The user asked for a pop-up like Dribbble's shot viewer when a picture is clicked, and sent a screenshot of it. A first version followed that screenshot closely: a 74%-wide column with two round dark buttons at the top right. The user asked for it not to copy the reference, so the idea is kept and the look is the site's own. There is no Figma frame. The user ruled out arrows. The header picture was left out at first.

- **Which pictures open it.**
  - Any picture in the blocks: text-width, wide or window-wide. These are marked `data-lightbox-item` in DetailBlocks.astro.
  - A click anywhere on a Laptop or Tablet block opens that block's screenshot, without the device.
  - The header picture (`.detail-cover`) too, added after the user asked twice (22 Dec 2026).
    - It opens whole, not cut to 1130 × 680 as on the page.
    - Its rounding comes from its frame, `.detail-cover`, and so does its focus ring, because the frame hides anything outside it.
  - These pictures show a zoom-in cursor.
- **How it looks.**
  - The picture is one tall column, 1130 wide like the page's wide pictures, with the same 16 rounding.
  - It rises over the page, which blurs and darkens behind it.
  - It scrolls up and down, and a picture shorter than the window sits in the middle.
  - Rounding: the picture keeps its page rounding, grown in proportion to its size. A picture 1130 wide gets about 27px; zoomed, 34px.
    - Many pictures have their own round corners drawn in, on white, which the page's 16px rounding covers. A fixed rounding left white slivers at the corners once the picture was shown larger (user, 22 Dec 2026).
    - A 1px trim all round (`clip-path`) hides the light edge of those drawn corners.
    - Window-wide pictures stay square, as they are on the page.
- **Controls.** At first a white pill at the bottom centre held the title, zoom and ×, but it covered the picture while scrolling, so the user moved the buttons (22 Dec 2026).
  - × (filled dark) and zoom (white, outlined like the pills) are round buttons stacked at the top right.
  - On a desktop they sit in the middle of the room beside the column, so they never cover the picture. The project title is no longer shown.
  - Zoom makes the column as wide as the window. A click on the picture does the same, and the spot in view stays put.
  - When the picture fills the width (on a phone, or zoomed), the buttons sit over it, so they can hide.
    - They hide after a real scroll down, 120px in one direction.
    - They come back after 40px up, near the top, when the picture is tapped, or when Tab reaches them.
    - They hide with a plain 0.25s fade where they stand. A rise, then a slide out one by one, were both too much (user, 22 Dec 2026).
    - The zoom's own scrolling, which keeps the spot in view, does not count as a scroll. Before this fix the buttons hid as soon as zoom was pressed.
- **Phone.** The column fills the phone's width, so there is no zoom button; × stays at the top right.
- **Closing.** Esc, the × button or a click beside the picture closes it, after a fade.
- **Code.** The viewer is src/components/detail/DetailLightbox.astro, a `<dialog>` that takes the project title. It is driven by `initLightbox` in src/js/detail-page.js, and its styles are at the end of _detail.scss.
- **Scrolling.** The smooth scroll stops while the viewer is open, and the page behind it is locked.
  - Locking hides a scroll bar that takes room (with a mouse on a Mac). The page then widened, so its content slid 7.5px sideways as the viewer opened and slid back on closing (user, 22 Dec 2026).
  - The bar's width is now measured on opening and kept as padding on `<html>` (`--lightbox-bar`), then removed when the viewer closes.
  - `scrollbar-gutter: stable` was tried first and kept no room there.
- **Back button (user, after a UX check).** Back on a phone, button or swipe, now closes the viewer instead of leaving the page.
  - Opening the viewer adds a history entry at the same address. Barba ignores a popstate to the same address, so it does not reload the page.
  - Closing the viewer any other way (×, Esc, a click beside the picture) removes that entry, so the next Back leaves the page as usual.
- **Keyboard.** Each picture is a button: `tabindex="0"`, `role="button"`, and the label "View larger: …".
  - Enter or space opens the viewer.
  - On closing, the focus goes back to the picture.
  - A picture reached by Tab gets a ring around it.

## Card corners on tablets and phones (22 Dec 2026)

Below 1024 px, the "More" cards at the foot of a project page now have 8px corners. They are the Work page's cards, which have been 8px there since 9 Dec 2026, and before this change they stayed at 16px. The header picture and the pictures in the blocks keep 16px, because they are large pictures rather than small cards.

On a desktop, every corner on the page is `radius(16)`. That is Figma's 16px at 1440 wide; on wider screens it grows with the layout (about 18.7px at 1680 wide) and never goes under 16px. The user chose to keep it this way.

## Scroll menu ends at "More" (22 Dec 2026)

The user said the scroll menu (`.detail-progress`) should not run through "More". It used to count the page from the top to the end of the scroll, including "More" and the footer.

- **Range.** It now counts the project only: from the page's top to the point where "More" reaches the bottom of the window. The last tick lights as the last block comes fully into view, and a click on a tick goes to its place in this range. A page without "More" still counts to the end of the scroll.
- **Hiding.** Once "More" is 40% up the window, the menu fades away (`.is-away`). It stays away over the footer and comes back when the page is scrolled up past that point.

## Skeleton while pictures load (22 Dec 2026)

The user asked for this after seeing Dribbble's shot page, which shows a grey box until each picture is in. The project page now uses the site's existing skeleton (src/js/skeleton.js, a soft grey that breathes, then the picture fades in) on the header, the blocks' pictures, the laptop's and tablet's screens and the More cards.

Those pictures also get a static grey background in CSS (`--skeleton-from`), shown from the first paint. On a slow line the pictures arrived before the scripts and left a white hole.

All 61 project pictures are opaque, so the grey never shows once a picture is in. This was checked on a production build with a throttled network.

## Also in Live Sites (22 Dec 2026)

Of the 21 projects with a page, 16 were Design Showcase in Sanity, so they did not appear under Live Sites. Figma 2654:846 shows most of them there, with the "Live" badge.

The user wanted them in both tabs. The choice was a flag (one document, one page) rather than a second document per project, which is how Sensia and WELLMO came to be listed twice.

- **Studio.** A project has a new checkbox, "Juga tampil di Live Sites" (`alsoLive`). It is hidden when the project's kind is already Live Sites.
- **scripts/cms.mjs** (`withAlsoLive`). A ticked project is followed in the list by a copy of itself with the kind Live Sites and not selected. Live Sites therefore keeps the Studio's drag order, and Selected Work does not show the project twice.
- **The page.** `[slug].astro` and "More" already keep the first entry of a slug, so the page stays one. Its breadcrumb and "More" follow the main kind.
- **Search.** A project in both tabs appears in both result groups.
- **Testing.** This was tested locally by adding the copies to the generated work-page.json; Sanity was not changed. The work page showed 21 Live Sites. The section on the Work page shows at most 9, as designed.

## Scroll menu: ticks at each part, and a preview (23 Dec 2026)

The user wanted to see what is at each tick of the scroll menu, and for a click to stop right at each part (the top, Description, The Challenge…), not somewhere in the middle of one.

- **Ticks.** Still nine, all alike (Figma 2577:9341). Each part (the page's top, then each text block) starts exactly at a tick of its own: its heading 120px below the window's top, clear of the bar. The other ticks go to the long parts, by their length, evenly through them. The places are worked out again on each update, as the page grows while its pictures load. A click on a part's tick stops at its heading.
- **Preview.** Over a tick (hover or keyboard focus), a white card beside it shows a picture, the part's name and "Part 3 of 5". On a part's own tick, the picture is that part's first one (the header picture at the top; on a text block, the picture after it). On the other ticks, it is the picture at that spot, cut around it. A laptop's or tablet's page is framed in dark. The card is 200 wide, with no border (the user found it heavy), a soft layered shadow and a faint edge inside the picture only, so a white picture keeps its shape.
- **Feel.** Each tick answers across 40px to its left, the line as it was. The card waits 0.1s before it comes up (none from the keyboard), so a passing mouse does not flash it, then follows at once. Pictures crossfade (0.15s) once the new one is ready; with reduced motion they switch.
- **Tried and dropped.** A text card (heading and two lines) for text blocks, which changed the card's size from tick to tick; and a Notion-style contents list opening from the ticks, five ticks only. The user kept the ticks and the picture card. Twelve ticks were too many.
- **Page transitions.** The menu sits outside `<article class="detail">` now and is centred by its margins, not a transform. The transition moves and blurs the article, which carried the fixed menu inside it off the screen until it ended, so the menu showed late.
