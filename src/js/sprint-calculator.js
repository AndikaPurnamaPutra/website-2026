import barba from "@barba/core";
import gsap from "gsap";
import { sprintServices } from "../data/sprint.js";
import { startSmoothScroll, stopSmoothScroll } from "./smooth-scroll.js";

// "Build your sprint." (src/components/home/SprintCalculator.astro; Figma
// 2706:1106, 18 Dec 2026). "See what it'll cost" opens it (without JS the
// link goes to /contact); ×, a click outside the panel or Esc close it.
// Each ticked service becomes a bar on the board, placed by
// src/data/sprint.js.
// Motion (user, 18 Dec 2026, after a plain dissolve read as no motion):
// - opening: the panel's parts one after another, the board's days drawn
//   down, then the "First concept" line;
// - ticking: the bars already there glide to their new place, and the new
//   bar grows from its first day to its last, its text after it;
// - unticking: the bar shrinks back to its first day and goes, and only
//   then do the others glide up and over into the room it left.
// - the summary by the button counts to the sprint's days and services;
// - a row and its bar light together when either is pointed at.
// Only transform, opacity and clip-path move (the bars' width and blur made
// the board stick).
const GROW = 0.7;
const SHRINK = 0.4;
const GLIDE = 0.55;

// Start day of each picked service (1-based): the latest of `lag` days after
// the start of each picked service it follows (src/data/sprint.js).
export function planSprint(picked) {
  const starts = {};
  return sprintServices
    .filter((service) => picked.has(service.id))
    .map((service) => {
      const start = Math.max(1, ...Object.entries(service.after)
        .filter(([id]) => id in starts)
        .map(([id, lag]) => starts[id] + lag));
      starts[service.id] = start;
      return { id: service.id, start, end: start + service.days - 1 };
    });
}

export function initSprintCalculator() {
  const dialog = document.querySelector("[data-sprint]");
  const openers = document.querySelectorAll("[data-sprint-open]");
  if (!dialog || !openers.length) return () => {};

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const inputs = [...dialog.querySelectorAll("[data-sprint-input]")];
  const list = dialog.querySelector(".sprint__bars");
  const bars = new Map([...dialog.querySelectorAll("[data-sprint-bar]")].map((bar) => [bar.dataset.sprintBar, bar]));
  const shown = new Set(); // on the board, not on their way out
  const options = new Map([...dialog.querySelectorAll("[data-sprint-option]")].map((row) => [row.dataset.sprintOption, row]));
  const summary = dialog.querySelector("[data-sprint-summary]");
  const daysOut = dialog.querySelector("[data-sprint-days]");
  const countOut = dialog.querySelector("[data-sprint-count]");
  const nounOut = dialog.querySelector("[data-sprint-noun]");
  const figures = { days: 0, count: 0 };
  const listeners = [];
  const on = (target, type, handler) => {
    target.addEventListener(type, handler);
    listeners.push(() => target.removeEventListener(type, handler));
  };

  // The bar's corners stay round while it grows or shrinks.
  const radius = () => getComputedStyle(bars.values().next().value).borderTopLeftRadius;
  const shut = () => `inset(0% 100% 0% 0% round ${radius()})`;
  const whole = () => `inset(0% 0% 0% 0% round ${radius()})`;

  const update = (animate = !reduceMotion) => {
    const plan = planSprint(new Set(inputs.filter((input) => input.checked).map((input) => input.value)));
    const planned = new Set(plan.map(({ id }) => id));
    const box = list.getBoundingClientRect();

    // The sprint's length (its last day) and how many services.
    const days = Math.max(0, ...plan.map(({ end }) => end));
    summary.classList.toggle("is-empty", !plan.length);
    nounOut.textContent = plan.length === 1 ? "service" : "services";
    gsap.to(figures, {
      days,
      count: plan.length,
      duration: animate ? 0.6 : 0,
      ease: "power2.out",
      overwrite: true,
      onUpdate: () => {
        daysOut.textContent = Math.round(figures.days);
        countOut.textContent = Math.round(figures.count);
      },
    });
    let leaving = false;

    // Where the staying bars are now (with any glide still under way).
    const before = new Map();
    shown.forEach((id) => {
      if (planned.has(id)) before.set(id, bars.get(id).getBoundingClientRect());
    });

    // Leaving: lifted out of the grid where it is (an absolute item with a
    // grid cell is placed in that cell), shrunk back to its first day.
    shown.forEach((id) => {
      if (planned.has(id)) return;
      shown.delete(id);
      const bar = bars.get(id);
      const rect = bar.getBoundingClientRect();
      gsap.killTweensOf([bar, ...bar.children]);
      const hide = () => {
        bar.hidden = true;
        gsap.set(bar, { clearProps: "position,left,top,width,clipPath,x,y" });
        gsap.set(bar.children, { clearProps: "opacity,x" });
      };
      if (!animate) return hide();
      leaving = true;
      bar.style.gridColumn = "";
      bar.style.gridRow = "";
      gsap.set(bar, { position: "absolute", left: rect.left - box.left, top: rect.top - box.top, width: rect.width, x: 0, y: 0 });
      gsap.to(bar.children, { opacity: 0, duration: 0.15, ease: "none" });
      gsap.fromTo(bar, { clipPath: whole() }, { clipPath: shut(), duration: SHRINK, ease: "power2.inOut", onComplete: hide });
    });

    // The new places: a row each, in the list's order.
    plan.forEach(({ id, start, end }, row) => {
      const bar = bars.get(id);
      bar.style.gridColumn = `${start} / ${end + 1}`;
      bar.style.gridRow = row + 1;
      bar.querySelector("[data-sprint-range]").textContent = `Day ${start}-${end}`;
    });

    // The others wait for a leaving bar to have shrunk.
    const glideAt = leaving ? SHRINK * 0.85 : 0;
    let glided = false;
    plan.forEach(({ id }) => {
      const bar = bars.get(id);
      if (before.has(id)) {
        const from = before.get(id);
        const to = bar.getBoundingClientRect();
        const x = from.left - to.left;
        const y = from.top - to.top;
        if (animate && (Math.abs(x) > 0.5 || Math.abs(y) > 0.5)) {
          glided = true;
          gsap.killTweensOf(bar, "x,y");
          gsap.fromTo(bar, { x, y }, { x: 0, y: 0, duration: GLIDE, ease: "power3.inOut", delay: glideAt });
        }
        return;
      }
      // Coming in (or back while it was shrinking).
      shown.add(id);
      gsap.killTweensOf([bar, ...bar.children]);
      gsap.set(bar, { clearProps: "position,left,top,width,x,y" });
      bar.hidden = false;
      if (!animate) {
        gsap.set(bar, { clearProps: "clipPath" });
        gsap.set(bar.children, { clearProps: "opacity,x" });
        return;
      }
      // Grows once the others have started to make room.
      const at = glided || before.size ? 0.15 : 0;
      gsap.timeline({ delay: at, onComplete: () => gsap.set(bar, { clearProps: "clipPath" }) })
        .fromTo(bar, { clipPath: shut() }, { clipPath: whole(), duration: GROW, ease: "power3.inOut" })
        .fromTo(bar.children, { opacity: 0, x: -8 }, { opacity: 1, x: 0, duration: 0.4, stagger: 0.08, ease: "power2.out", clearProps: "opacity,x" }, GROW * 0.45);
    });
  };

  // Opening: the panel's parts one after another, the days drawn down. Each
  // tween has its end written out and is cleared after: the close and quote
  // buttons have CSS transitions on opacity (their hover), and a from() read
  // their start as the end and left them invisible.
  // While it plays, the panel's CSS transitions are off (.is-intro): the
  // close and quote buttons' opacity transitions (their hover) faded them
  // out from full when the opening hid them, so they showed, went and came
  // back (user, 18 Dec 2026).
  let intro;
  const playIntro = () => {
    intro?.progress(1).kill();
    if (reduceMotion) return;
    const q = gsap.utils.selector(dialog);
    dialog.classList.add("is-intro");
    intro = gsap.timeline({
      defaults: { ease: "power3.out" },
      onComplete: () => dialog.classList.remove("is-intro"),
      onInterrupt: () => dialog.classList.remove("is-intro"),
    });
    const show = (targets, from, to, at) => intro.fromTo(q(targets), from, { ...to, clearProps: Object.keys(from).join(",") }, at);
    show(".sprint__close, .sprint__titles, .sprint__intro", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.06 }, 0.05);
    show(".sprint__options", { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0.1);
    show(".sprint__option, .sprint__contact", { opacity: 0, x: -20 }, { opacity: 1, x: 0, duration: 0.6, stagger: 0.06 }, 0.2);
    show(".sprint__weeks span", { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08 }, 0.3);
    show(".sprint__day", { scaleY: 0, transformOrigin: "50% 0%" }, { scaleY: 1, duration: 0.8, stagger: 0.03, ease: "power2.out" }, 0.3);
    show(".sprint__concept", { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.8, ease: "power2.inOut" }, 0.7);
    show(".sprint__bar:not([hidden])", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.06 }, 0.5);
    show(".sprint__summary, .sprint__quote", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.06 }, 0.55);
  };

  // Leaving for another page from the pop-up ("Schedule a call", "Get a
  // quote"): it fades with the page (src/js/page-transition.js) instead of
  // standing over it until the page was gone, and the smooth scroll is left
  // to the transition (user, 18 Dec 2026: it lagged).
  let leavingPage = false;
  const links = [...new Set([...dialog.querySelectorAll("a[href]")].map((a) => a.href))];

  const open = (event) => {
    event.preventDefault();
    if (dialog.open) return;
    dialog.showModal();
    stopSmoothScroll();
    playIntro();
    // Fetched now, so a click on them does not wait for the server.
    links.forEach((href) => {
      try {
        barba.prefetch(href);
      } catch {
        // No transitions on this page: the browser goes there itself.
      }
    });
  };
  const close = () => {
    if (!dialog.open || dialog.classList.contains("is-closing")) return;
    dialog.classList.add("is-closing");
    const done = () => {
      dialog.classList.remove("is-closing");
      dialog.close();
    };
    if (reduceMotion) done();
    else setTimeout(done, 250);
  };

  openers.forEach((opener) => on(opener, "click", open));
  inputs.forEach((input) => on(input, "change", () => update()));
  on(dialog, "close", () => {
    if (!leavingPage) startSmoothScroll();
  });
  dialog.querySelectorAll("a[href]").forEach((a) => on(a, "click", (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    leavingPage = true;
    close();
  }));
  // Esc: the fade-out first.
  on(dialog, "cancel", (event) => {
    event.preventDefault();
    close();
  });
  // A click on the backdrop (the dialog itself, outside the panel) or ×.
  on(dialog, "click", (event) => {
    if (event.target === dialog || event.target.closest("[data-sprint-close]")) close();
  });
  // The (i) sits in the service's label: a click on it does not tick it.
  dialog.querySelectorAll("[data-sprint-info]").forEach((info) => on(info, "click", (event) => event.preventDefault()));

  // A row and its bar light together.
  const link = (id, on) => {
    options.get(id)?.classList.toggle("is-linked", on);
    bars.get(id)?.classList.toggle("is-linked", on && !bars.get(id).hidden);
  };
  options.forEach((row, id) => {
    on(row, "pointerenter", () => link(id, true));
    on(row, "pointerleave", () => link(id, false));
  });
  bars.forEach((bar, id) => {
    on(bar, "pointerenter", () => link(id, true));
    on(bar, "pointerleave", () => link(id, false));
  });

  update(false);

  return () => {
    listeners.forEach((off) => off());
    intro?.progress(1).kill();
    bars.forEach((bar) => gsap.killTweensOf([bar, ...bar.children]));
    gsap.killTweensOf(figures);
    if (dialog.open) {
      dialog.close();
      if (!leavingPage) startSmoothScroll();
    }
  };
}
