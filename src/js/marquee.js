import gsap from "gsap";
import { designPx } from "./design-px.js";

// Endless marquees moved on GSAP's ticker, 40 Figma px per second unless
// data-marquee-speed sets another speed:
// - Trusted Clients testimonials (approved proposal, not in Figma): to the
//   left at 55 px/s (40 felt almost still; user), keep moving on hover (user
//   decision); not pushed by the page scroll (it sped up as one scrolled;
//   user, 10 Nov 2026: removed).
// - Contact gallery, data-marquee="pause scroll", 75 px/s (60 felt slow for
//   large pictures; user), pushed by the scroll as the testimonials (1.5×,
//   easing towards 1500 px/s):
//   - "pause": its own movement stops while hovered or keyboard-focused;
//     the scroll still pushes it (user decision).
//   - "scroll": the page scroll pushes it: down → to the left, up → to the
//     right, faster with faster scrolling; afterwards it keeps going the way
//     of the last scroll.
// Static (Figma layout) with reduced motion.
const SPEED = 40; // Figma px per second
const SCROLL_PUSH = 1; // marquee px per scrolled px, unless data-marquee-push sets another
const KNEE = 0.6; // share of data-marquee-max up to which the push is not softened
const EASE = 6; // how fast the speed follows a change (per second)
// Larger steps are jumps (scroll restored after a reload, anchors), not a
// scroll gesture: they do not push the marquee.
const MAX_STEP = 120;

function initMarquee(marquee) {
  const options = (marquee.dataset.marquee || "").split(" ");
  const baseSpeed = Number(marquee.dataset.marqueeSpeed) || SPEED;
  const push = Number(marquee.dataset.marqueePush) || SCROLL_PUSH;
  // Figma px per second it tends to, if data-marquee-max is set (a hard swipe
  // would otherwise fling it): the push is as it is up to KNEE of it, then
  // eases towards it without ever hitting it (a hard limit felt like a brake;
  // user).
  const max = Number(marquee.dataset.marqueeMax) || Infinity;
  const soften = (value) => {
    if (max === Infinity) return value;
    const limit = max * designPx();
    const knee = limit * KNEE;
    const size = Math.abs(value);
    if (size <= knee) return value;
    return Math.sign(value) * (knee + (limit - knee) * Math.tanh((size - knee) / (limit - knee)));
  };
  const track = marquee.querySelector("[data-marquee-track]");
  const originals = [...track.children];

  // A second copy of the items makes the loop seamless; with few items (the
  // CMS allows 3 testimonials) more copies, until the row covers the screen
  // plus one loop, so no gap ever shows (sized for the widest screen it could
  // be resized to).
  const addCopy = () =>
    originals.forEach((item) => {
      const clone = item.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      clone.querySelectorAll("a").forEach((link) => link.setAttribute("tabindex", "-1"));
      if (clone.matches("a")) clone.setAttribute("tabindex", "-1");
      track.append(clone);
    });
  addCopy();

  // Distance from the first item to its copy (one set including the gap).
  const loopWidth = () => track.children[originals.length].offsetLeft - track.children[0].offsetLeft;
  const screenWidth = Math.max(window.innerWidth, window.screen?.width || 0);
  for (let copies = 2; copies < 8 && track.offsetLeft + track.scrollWidth < screenWidth + loopWidth(); copies++) addCopy();

  let loop = loopWidth();
  let x = 0;
  let speed = 0; // px per second, negative = to the left
  let direction = -1;
  let held = false;
  let checkHeld = () => {};
  let lastScroll = window.scrollY;
  const setX = gsap.quickSetter(track, "x", "px");

  // Only on the screen (user, 10 Dec 2026): moved on every frame wherever
  // the page was, its style rewritten for nothing, and kept the browser's
  // inspector busy. It goes on from where it stopped.
  let visible = true;
  const view = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { rootMargin: "100px 0px" });
  view.observe(marquee);

  const tick = (time, deltaMs) => {
    if (!visible) {
      lastScroll = window.scrollY;
      return;
    }
    const dt = Math.min(deltaMs / 1000, 0.1);
    checkHeld();
    const scroll = window.scrollY;
    const scrolled = scroll - lastScroll;
    lastScroll = scroll;
    // Held: no movement of its own, only the push of the scroll.
    const own = () => (held ? 0 : direction * baseSpeed * designPx());
    let target = own();
    if (options.includes("scroll") && scrolled !== 0 && Math.abs(scrolled) < MAX_STEP && dt > 0) {
      direction = scrolled > 0 ? -1 : 1;
      target = soften(own() - (scrolled / dt) * push);
    }
    speed += (target - speed) * Math.min(1, dt * EASE);
    x = gsap.utils.wrap(-loop, 0, x + speed * dt);
    setX(x);
  };

  const onResize = () => {
    const next = loopWidth();
    x *= next / loop;
    loop = next;
  };

  const events = new AbortController();
  if (options.includes("pause")) {
    // Held while the pointer is on an item, not on the marquee's whole box
    // (its empty space below the shorter items held it too; user), read
    // every frame, as the items also slide out from under a still pointer.
    // Keyboard focus also holds it; focus left by a click does not.
    const items = [...track.children];
    checkHeld = () => (held = items.some((item) => item.matches(":hover")) || marquee.querySelector(":focus-visible") !== null);
  }

  gsap.ticker.add(tick);
  window.addEventListener("resize", onResize, { signal: events.signal });

  return () => {
    events.abort();
    view.disconnect();
    gsap.ticker.remove(tick);
    gsap.set(track, { clearProps: "transform" });
    track.querySelectorAll("[aria-hidden='true']").forEach((clone) => clone.remove());
  };
}

export function initMarquees() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const cleanups = [...document.querySelectorAll("[data-marquee]")].map(initMarquee);
  return () => cleanups.forEach((cleanup) => cleanup());
}
