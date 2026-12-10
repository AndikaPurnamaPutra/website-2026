import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { getSmoothScroll } from "./smooth-scroll.js";

// The project page's moving parts (/work/<slug>, src/pages/work/[slug].astro):
// Share, the tablets' screens and the scroll menu. "More <kind>" is the Work
// page's drag row (src/js/work-drag.js).
export function initDetailPage() {
  const page = document.querySelector(".detail");
  if (!page) return () => {};
  const cleanups = [initShare(page), initTablets(page), initProgress(page)];
  return () => cleanups.forEach((cleanup) => cleanup());
}

// Share: the phone's share sheet where there is one, otherwise the address
// copied, with "Link copied" under the button for a moment.
function initShare(page) {
  const button = page.querySelector("[data-detail-share]");
  if (!button) return () => {};
  const note = button.querySelector("[data-detail-share-note]");
  let timer;
  const onClick = async () => {
    const url = location.href.split("#")[0];
    if (navigator.share && matchMedia("(hover: none)").matches) {
      try {
        await navigator.share({ title: button.dataset.title, url });
      } catch {
        // Closed without sharing.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      note.textContent = "Link copied";
    } catch {
      note.textContent = url;
    }
    button.classList.add("is-copied");
    clearTimeout(timer);
    timer = setTimeout(() => button.classList.remove("is-copied"), 1800);
  };
  button.addEventListener("click", onClick);
  return () => {
    clearTimeout(timer);
    button.removeEventListener("click", onClick);
  };
}

// Tablet (user, 10 Dec 2026): the section stops in the window first (pinned,
// its middle at the window's middle), the page on its screen scrolls from
// its top to its bottom, one px of the screen per px scrolled, and only then
// the page goes on. Reduced motion: no pin, the screen stays at its top.
function initTablets(page) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const tweens = [...page.querySelectorAll("[data-detail-tablet]")].map((section) => {
    const picture = section.querySelector("[data-detail-tablet-page]");
    const screen = picture.parentElement;
    const travel = () => Math.max(0, picture.offsetHeight - screen.clientHeight);
    return gsap.to(picture, {
      y: () => -travel(),
      ease: "none",
      scrollTrigger: {
        trigger: section,
        // A section taller than the window stops with its middle at the
        // window's; a shorter one too (so it sits in the middle).
        start: "center center",
        end: () => `+=${travel()}`,
        pin: true,
        // The blocks are a flex column, where ScrollTrigger adds no room
        // for the hold by default: the sections below then slid under the
        // tablet (user, 10 Dec 2026).
        pinSpacing: true,
        scrub: true,
        invalidateOnRefresh: true,
      },
    });
  });
  // The pictures load lazily: measure again once each has its height.
  const refresh = () => ScrollTrigger.refresh();
  const pictures = [...page.querySelectorAll("[data-detail-tablet-page]")].filter((img) => !img.complete);
  pictures.forEach((img) => img.addEventListener("load", refresh, { once: true }));
  return () => {
    pictures.forEach((img) => img.removeEventListener("load", refresh));
    tweens.forEach((tween) => {
      tween.scrollTrigger?.kill();
      tween.kill();
    });
  };
}

// Scroll menu: nine ticks for the page from its top to its bottom; the
// nearest to where it is now is marked, and a click goes to its place.
function initProgress(page) {
  const menu = page.querySelector("[data-detail-progress]");
  if (!menu) return () => {};
  const ticks = [...menu.querySelectorAll("[data-detail-tick]")];
  const last = ticks.length - 1;
  let active = -1;
  const mark = (progress) => {
    const index = Math.round(progress * last);
    if (index === active) return;
    ticks[active]?.classList.remove("is-active");
    ticks[index].classList.add("is-active");
    ticks[index].setAttribute("aria-current", "true");
    ticks[active]?.removeAttribute("aria-current");
    active = index;
  };
  // Worked out from the scroll position, not the trigger's own progress,
  // which is out of date right after a refresh (the page grows as its
  // pictures load).
  const update = () => {
    const length = trigger.end - trigger.start;
    mark(length > 0 ? gsap.utils.clamp(0, 1, (trigger.scroll() - trigger.start) / length) : 0);
  };
  const trigger = ScrollTrigger.create({
    trigger: page,
    start: "top top",
    end: "bottom bottom",
    onUpdate: update,
  });
  ScrollTrigger.addEventListener("refresh", update);
  update();
  const onClick = (event) => {
    const tick = event.target.closest("[data-detail-tick]");
    if (!tick) return;
    const target = trigger.start + (Number(tick.dataset.detailTick) / last) * (trigger.end - trigger.start);
    const lenis = getSmoothScroll();
    if (lenis) lenis.scrollTo(target);
    else window.scrollTo({ top: target, behavior: "smooth" });
  };
  menu.addEventListener("click", onClick);
  return () => {
    menu.removeEventListener("click", onClick);
    ScrollTrigger.removeEventListener("refresh", update);
    trigger.kill();
  };
}
