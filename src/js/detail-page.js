import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { getSmoothScroll } from "./smooth-scroll.js";

// The project page's moving parts (/work/<slug>, src/pages/work/[slug].astro):
// Share, the tablets' screens and the scroll menu. "More <kind>" is the Work
// page's drag row (src/js/work-drag.js).
export function initDetailPage() {
  const page = document.querySelector(".detail");
  if (!page) return () => {};
  const cleanups = [initShare(page), initLike(page), initTablets(page), initProgress(page)];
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

// Like (placeholder, user 11 Dec 2026): filled and one more while pressed,
// remembered in this browser only (nothing is counted anywhere yet).
function initLike(page) {
  const button = page.querySelector("[data-detail-like]");
  if (!button) return () => {};
  const key = `oww-like-${button.dataset.detailLike}`;
  const count = button.querySelector("[data-detail-like-count]");
  const base = Number(button.dataset.count) || 0;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // The number rolls digit by digit, as an odometer (user, 11 Dec 2026):
  // only the digits that change move (10 → 11: the last one), the old one
  // sliding up and out, the new one in from below (the other way when
  // unliked). Each digit has its own window (_detail.scss); one more or
  // fewer digit (9 → 10) rolls in or out at the front.
  const timing = { duration: 320, easing: "cubic-bezier(0.33, 1, 0.68, 1)" };
  const rollDigit = (slot, digit, up) => {
    const old = slot.lastElementChild;
    if (old && old.textContent === digit) return;
    slot.querySelectorAll("[data-leaving]").forEach((number) => number.remove());
    const next = document.createElement("span");
    next.textContent = digit;
    slot.append(next);
    if (!old) return;
    old.dataset.leaving = "";
    const out = up ? "-100%" : "100%";
    const done = () => old.remove();
    old.animate([{ transform: "translateY(0)", opacity: 1 }, { transform: `translateY(${out})`, opacity: 0 }], timing).finished.then(done, done);
    next.animate([{ transform: `translateY(${up ? "100%" : "-100%"})`, opacity: 0 }, { transform: "translateY(0)", opacity: 1 }], timing);
  };
  const newSlot = () => {
    const slot = document.createElement("span");
    slot.className = "detail-like__digit";
    return slot;
  };
  const roll = (value, up) => {
    const digits = String(value).split("");
    const slots = [...count.children];
    if (still || !count.animate) {
      count.replaceChildren(...digits.map((digit) => {
        const slot = newSlot();
        slot.append(Object.assign(document.createElement("span"), { textContent: digit }));
        return slot;
      }));
      return;
    }
    while (slots.length < digits.length) {
      const slot = newSlot();
      count.prepend(slot);
      slots.unshift(slot);
    }
    // Digits no longer needed at the front roll out, then go.
    slots.slice(0, slots.length - digits.length).forEach((slot) => {
      const old = slot.lastElementChild;
      const done = () => slot.remove();
      if (!old) return done();
      old.animate([{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: `translateY(${up ? "-100%" : "100%"})` }], timing).finished.then(done, done);
    });
    slots.slice(slots.length - digits.length).forEach((slot, i) => rollDigit(slot, digits[i], up));
  };
  const show = (liked, animate = false) => {
    button.setAttribute("aria-pressed", String(liked));
    const value = base + (liked ? 1 : 0);
    if (animate) roll(value, liked);
    else if (count.textContent !== String(value)) {
      count.replaceChildren(...String(value).split("").map((digit) => {
        const slot = newSlot();
        slot.append(Object.assign(document.createElement("span"), { textContent: digit }));
        return slot;
      }));
    }
  };
  let liked = false;
  try {
    liked = localStorage.getItem(key) === "1";
  } catch {
    // Storage blocked: starts unliked.
  }
  show(liked);
  const onClick = () => {
    liked = !liked;
    show(liked, true);
    // The pop and burst (_detail.scss), played again on each like.
    button.classList.remove("is-popping");
    if (liked) {
      void button.offsetWidth;
      button.classList.add("is-popping");
    }
    try {
      if (liked) localStorage.setItem(key, "1");
      else localStorage.removeItem(key);
    } catch {
      // Not remembered.
    }
  };
  const onEnd = (event) => {
    if (event.animationName === "like-pop") button.classList.remove("is-popping");
  };
  button.addEventListener("click", onClick);
  button.addEventListener("animationend", onEnd);
  return () => {
    button.removeEventListener("click", onClick);
    button.removeEventListener("animationend", onEnd);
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

// Scroll menu: nine ticks for the page from its top to the end of the scroll
// (the footer included); the
// nearest to where it is now is marked, and a click goes to its place.
function initProgress(page) {
  const menu = page.querySelector("[data-detail-progress]");
  if (!menu) return () => {};
  const ticks = [...menu.querySelectorAll("[data-detail-tick]")];
  const last = ticks.length - 1;
  let active = -1;
  const mark = (progress) => {
    // Each tick grows and darkens as the page nears its place and shrinks
    // as it leaves (--on, 0 to 1), so the mark flows from tick to tick with
    // the scroll instead of jumping (user, 14 Dec 2026: it felt stiff).
    const at = progress * last;
    ticks.forEach((tick, i) => {
      tick.style.setProperty("--on", Math.max(0, 1 - Math.abs(at - i)).toFixed(3));
    });
    const index = Math.round(at);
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
    // To the very end of the scroll, the footer included: ended at the
    // article's bottom, the last tick was reached with the footer still to
    // come (user, 14 Dec 2026).
    end: "max",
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
  // Dark over the tablet's section (Figma 2587:15200): while the section,
  // or its pin (the held stretch), is behind the menu, in the window's
  // middle.
  const darks = [...page.querySelectorAll("[data-detail-tablet]")].map((section) => {
    const area = section.parentElement?.classList.contains("pin-spacer") ? section.parentElement : section;
    return ScrollTrigger.create({
      trigger: area,
      start: "top center",
      end: "bottom center",
      onToggle: (self) => menu.classList.toggle("is-on-dark", self.isActive),
    });
  });
  menu.addEventListener("click", onClick);
  return () => {
    darks.forEach((dark) => dark.kill());
    menu.classList.remove("is-on-dark");
    menu.removeEventListener("click", onClick);
    ScrollTrigger.removeEventListener("refresh", update);
    trigger.kill();
  };
}
