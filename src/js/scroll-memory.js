import { ScrollTrigger } from "gsap/ScrollTrigger";

// Keeps the scroll position on reload and back/forward. The browser's own
// restoration runs before the pinned sections have added their scroll length
// (and before ScrollTrigger's load refresh), so the page could land at the
// top. The position is saved when leaving the page and set again once the
// pins exist, and once more after the load, the web fonts and a refresh.
// A link to the page (a new navigation) still starts at the top.
export function initScrollMemory() {
  if (!("scrollRestoration" in history)) return () => {};
  // Through ScrollTrigger, which put back the value it found ("auto") on
  // every refresh (src/js/page-transition.js).
  ScrollTrigger.clearScrollMemory("manual");

  const key = `scroll:${location.pathname}`;
  const save = () => {
    try {
      sessionStorage.setItem(key, String(window.scrollY));
    } catch {
      // Storage unavailable (private mode): nothing to keep.
    }
  };
  window.addEventListener("pagehide", save);

  const navigation = performance.getEntriesByType("navigation")[0];
  const returning = navigation && (navigation.type === "reload" || navigation.type === "back_forward");
  let saved = null;
  try {
    saved = returning && !location.hash ? sessionStorage.getItem(key) : null;
  } catch {
    saved = null;
  }

  if (saved !== null) {
    const restore = () => {
      window.scrollTo(0, Number(saved));
      ScrollTrigger.update();
    };
    restore();
    const loaded = new Promise((resolve) => {
      if (document.readyState === "complete") resolve();
      else window.addEventListener("load", resolve, { once: true });
    });
    Promise.all([loaded, document.fonts?.ready]).then(() => {
      ScrollTrigger.refresh();
      restore();
    });
  }

  return () => window.removeEventListener("pagehide", save);
}

// Keeps the place in the page when the window is resized across a
// breakpoint (user, 10 Dec 2026: opening the browser's inspector on the
// homepage sent it back to the top). gsap.matchMedia takes the sections
// that differ by size down and up again (Hero, Services, Milestone at
// 1024 wide or 600 high), and ScrollTrigger's next refresh then does not
// record the scroll before it measures the page at the top, so it never
// put it back; and where it was kept, it was the same number of pixels,
// another section once the sections' lengths changed (the inspector on the
// side, 1440 → 900 wide: Our Work became Services).
// So the place is noted as the scroll comes to rest: the section in the
// middle of the screen and how far through it (its pin's length included).
// (Not on the resize: by then the page is laid out at the new size.) After
// a resize it is put back after each refresh and each change of the page's
// length for KEEP_FOR, as the pins and the pictures settle. A phone's
// address bar changes the height without a refresh: the place is kept
// only as long. For the whole visit: Lenis's position is set with it.
const KEEP_FOR = 1000;
const REST = 150; // ms without scrolling before the place is noted

export function initResizeScrollKeeper(getLenis) {
  const blocks = () =>
    [...document.querySelectorAll("section")].map((section) =>
      section.parentElement?.classList.contains("pin-spacer") ? section.parentElement : section,
    );
  const middle = () => window.innerHeight / 2;
  const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

  // The innermost block across the middle of the screen.
  const note = () => {
    let index = -1;
    let share = 0;
    blocks().forEach((block, i) => {
      const box = block.getBoundingClientRect();
      if (box.height > 0 && box.top <= middle() && box.bottom > middle()) {
        index = i;
        share = (middle() - box.top) / box.height;
      }
    });
    return { index, share, page: window.scrollY / maxScroll(), top: window.scrollY <= 0 };
  };

  let place = null;
  let kept = null;
  let expiry = 0;
  let rest = 0;

  const onScroll = () => {
    if (kept) return;
    clearTimeout(rest);
    rest = setTimeout(() => (place = note()), REST);
  };
  const onResize = () => {
    clearTimeout(expiry);
    expiry = setTimeout(() => {
      kept = null;
      place = note();
    }, KEEP_FOR);
    if (!kept) kept = place;
  };
  const putBack = () => {
    if (!kept || kept.top) return;
    const block = kept.index >= 0 ? blocks()[kept.index] : null;
    let y = kept.page * maxScroll();
    if (block) {
      const box = block.getBoundingClientRect();
      y = box.top + window.scrollY + kept.share * box.height - middle();
    }
    y = Math.round(Math.min(maxScroll(), Math.max(0, y)));
    if (Math.abs(y - window.scrollY) < 1) return;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
    ScrollTrigger.update();
  };
  const length = new ResizeObserver(() => putBack());
  // The inspector's element picker switches Chrome's touch emulation off and
  // on again without a resize (user, 18 Dec 2026: the page went back to the
  // Hero): the sections built for touch are taken down and up as on a resize.
  const input = window.matchMedia("(hover: none)");

  place = note();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize);
  input.addEventListener("change", onResize);
  ScrollTrigger.addEventListener("refresh", putBack);
  length.observe(document.body);
  return () => {
    clearTimeout(expiry);
    clearTimeout(rest);
    length.disconnect();
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
    input.removeEventListener("change", onResize);
    ScrollTrigger.removeEventListener("refresh", putBack);
  };
}
