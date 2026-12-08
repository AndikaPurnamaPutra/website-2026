import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createTextInk } from "./text-ink.js";

// Milestones (Figma 2478:1415; user, 7 Dec 2026): the receipt comes out of
// the printer with the scroll, its torn end first (Figma 2478:1540 → 1665 →
// 1789), and goes back in on the way up.
// - Desktop (1024 wide and 600 high or more): the section is held at the top
//   of the screen while the receipt comes out, over about one and a third of
//   its length of scrolling.
// - Smaller screens: no hold; it comes out as the printer crosses the screen.
// - Reduced motion: it hangs out whole, as without JS.
// While it moves the printer's light blinks, as a printer at work, and each
// line comes out faint and darkens over its first few pixels out of the slot,
// as thermal print (user, 7 Dec 2026). The total ("Wonders") comes out grey
// and, once its line is printed, inks to black letter by letter; grey again
// if it goes back in (user, 8 Dec 2026; was a brand gradient):
// src/js/text-ink.js.
// The date is today's in Yogyakarta (the page shows the build's until then).
const HOLD = 1.3; // scrolling while held, in receipt lengths
const INK = 28; // px out of the slot over which a line darkens
const FAINT = 0.12; // a line's opacity as it leaves the slot
const IDLE = 220; // ms without movement before the light settles

const today = () =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", day: "2-digit", month: "short", year: "numeric" })
    .format(new Date())
    .toUpperCase();

export function initMilestoneReceipt() {
  const inner = document.querySelector("[data-milestone]");
  const receipt = inner?.querySelector("[data-receipt]");
  if (!inner || !receipt) return () => {};

  const date = inner.querySelector("[data-receipt-date]");
  if (date) date.textContent = today();

  const printer = inner.querySelector(".printer");
  const exit = receipt.parentElement;
  // The printed parts, each darkening on its own.
  const parts = [
    ...receipt.querySelectorAll(".receipt__head > *, .receipt__rule, .receipt__line, .receipt__thanks > *, .receipt__barcode"),
  ];
  const total = receipt.querySelector(".receipt__line--total dd");
  let totalInk = null;
  const ink = () => {
    const slot = exit.getBoundingClientRect().top;
    for (const part of parts) {
      const out = Math.min(Math.max((part.getBoundingClientRect().bottom - slot) / INK, 0), 1);
      part.style.opacity = FAINT + (1 - FAINT) * out;
    }
    if (totalInk) {
      const printed = total.getBoundingClientRect().bottom - slot >= INK;
      if (printed !== totalInk.shown) printed ? totalInk.reveal() : totalInk.hide();
    }
  };
  let idle = 0;
  const blink = () => {
    printer?.classList.add("is-printing");
    clearTimeout(idle);
    idle = setTimeout(() => printer?.classList.remove("is-printing"), IDLE);
  };

  const media = gsap.matchMedia();
  media.add(
    {
      held: "(min-width: 1024px) and (min-height: 600px)",
      motion: "(prefers-reduced-motion: no-preference)",
    },
    ({ conditions }) => {
      if (!conditions.motion) return;
      totalInk = total && createTextInk(total);
      const range = conditions.held
        ? { trigger: inner, start: "top top", end: () => `+=${receipt.offsetHeight * HOLD}`, pin: true }
        : { trigger: exit, start: "top 85%", end: "bottom 75%" };
      const scrollTrigger = {
        ...range,
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: () => {
          ink();
          blink();
        },
        onRefresh: ink,
      };
      // Up past its own length by its shadow too, so none of it shows under
      // the printer before the receipt starts.
      gsap.fromTo(receipt, { yPercent: -100, y: -24 }, { yPercent: 0, y: 0, ease: "none", scrollTrigger });
      return () => {
        parts.forEach((part) => part.style.removeProperty("opacity"));
        totalInk?.revert();
        totalInk = null;
      };
    },
  );

  return () => {
    clearTimeout(idle);
    printer?.classList.remove("is-printing");
    media.revert();
  };
}
