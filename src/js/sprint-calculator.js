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
// Phones (< 744, no Figma; user, 18 Dec 2026): a bottom sheet, and the board
// compact, each service a line on its days under its name; the line grows
// from its first day and shrinks back to it, as the desktop's bar.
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

  // Kept in <body> while the page is here, out of What we do: the section is
  // pinned (moved into a pin-spacer and back) when the layout changes, as
  // the inspector's element picker does (it turns touch emulation off), and
  // a modal dialog moved in the page leaves the top layer without closing:
  // it stood in the section and the page stayed locked (user, 18 Dec 2026).
  // Put back on the way out, so it leaves with the page.
  const home = dialog.parentElement;
  const homeNext = dialog.nextSibling;
  document.body.append(dialog);

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // The compact board (src/scss/components/_sprint-calculator.scss).
  const phone = window.matchMedia("(max-width: 743.98px)");
  const inputs = [...dialog.querySelectorAll("[data-sprint-input]")];
  const list = dialog.querySelector(".sprint__bars");
  // The board's box (it clips what stands out): its height is eased.
  const grid = dialog.querySelector(".sprint__grid");
  const bars = new Map([...dialog.querySelectorAll("[data-sprint-bar]")].map((bar) => [bar.dataset.sprintBar, bar]));
  const shown = new Set(); // on the board, not on their way out
  // Each bar's glide, stopped by hand: killTweensOf(bar, "x,y") missed a
  // glide still waiting out its delay, which then played over the new one.
  const glides = new Map();
  // Each bar's days being swapped (stopped by hand on the next change, so an
  // older swap does not land after a newer one).
  const swaps = new Map();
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
  const texts = (bar) => bar.querySelectorAll(".sprint__bar-name, .sprint__bar-days");
  const fill = (bar) => bar.querySelector(".sprint__bar-fill");

  const update = (animate = !reduceMotion) => {
    const plan = planSprint(new Set(inputs.filter((input) => input.checked).map((input) => input.value)));
    const planned = new Set(plan.map(({ id }) => id));
    const box = list.getBoundingClientRect();
    gsap.killTweensOf(grid, "height");
    grid.style.height = "";
    const oldHeight = grid.offsetHeight;
    const scrolled = dialog.scrollTop;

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
    const relabel = new Map(); // staying bars' new days, swapped mid-glide
    swaps.forEach((swap) => swap.kill());
    const swapped = new Set(swaps.keys());
    swaps.clear();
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
      glides.get(id)?.kill();
      glides.delete(id);
      gsap.killTweensOf([bar, ...bar.children]);
      const hide = () => {
        bar.hidden = true;
        gsap.set(bar, { clearProps: "position,left,top,width,clipPath,x,y" });
        gsap.set(bar.children, { clearProps: "opacity,x,scaleX,transformOrigin" });
      };
      if (!animate) return hide();
      leaving = true;
      bar.style.gridColumn = "";
      bar.style.gridRow = "";
      gsap.set(bar, { position: "absolute", left: rect.left - box.left, top: rect.top - box.top, width: rect.width, x: 0, y: 0 });
      gsap.to(texts(bar), { opacity: 0, duration: 0.15, ease: "none" });
      if (phone.matches) gsap.to(fill(bar), { scaleX: 0, transformOrigin: "0% 50%", duration: SHRINK, ease: "power2.inOut", onComplete: hide });
      else gsap.fromTo(bar, { clipPath: whole() }, { clipPath: shut(), duration: SHRINK, ease: "power2.inOut", onComplete: hide });
    });

    // The new places: a row each, in the list's order.
    plan.forEach(({ id, start, end }, row) => {
      const bar = bars.get(id);
      bar.style.gridColumn = `${start} / ${end + 1}`;
      bar.style.gridRow = row + 1;
      // The compact board's line (phones).
      bar.style.setProperty("--from", start);
      bar.style.setProperty("--span", end - start + 1);
      // A staying bar's days change as it glides (below): at once, the new
      // days stood on the bar while it was still on the old ones (user,
      // 18 Dec 2026: it looked like a jump).
      const range = `Day ${start}-${end}`;
      const label = bar.querySelector("[data-sprint-range]");
      if (animate && before.has(id) && label.textContent !== range) relabel.set(id, range);
      else label.textContent = range;
    });

    // The board's height follows the bars, eased (below). Held at the old
    // height before anything is measured: shorter for a moment, the pop-up
    // (scrolled down, on a phone) lost its scroll and everything in it
    // jumped (user, 18 Dec 2026). The box is held, not the list of bars:
    // held, the list squeezed its rows, and they jumped as it let go.
    const newHeight = grid.offsetHeight;
    const resize = animate && Math.abs(newHeight - oldHeight) > 0.5;
    if (resize) {
      grid.style.height = `${oldHeight}px`;
      dialog.scrollTop = scrolled;
    }

    // The others wait for a leaving bar to have shrunk.
    const glideAt = leaving ? SHRINK * 0.85 : 0;
    let glided = false;
    // A glide still under way stopped and undone before the new places are
    // measured (measured with it on, a bar ended a row off and jumped there
    // when ticked quickly; user, 18 Dec 2026). Where it was on screen is
    // in `before`, so it goes on from there.
    before.forEach((_, id) => {
      const bar = bars.get(id);
      glides.get(id)?.kill();
      glides.delete(id);
      gsap.set(bar, { x: 0, y: 0 });
    });
    plan.forEach(({ id }) => {
      const bar = bars.get(id);
      if (before.has(id)) {
        const from = before.get(id);
        const to = bar.getBoundingClientRect();
        const x = from.left - to.left;
        const y = from.top - to.top;
        if (animate && (Math.abs(x) > 0.5 || Math.abs(y) > 0.5)) {
          glided = true;
          glides.set(id, gsap.fromTo(bar, { x, y }, { x: 0, y: 0, duration: GLIDE, ease: "power3.inOut", delay: glideAt }));
        }
        return;
      }
      // Coming in (or back while it was shrinking).
      shown.add(id);
      glides.get(id)?.kill();
      glides.delete(id);
      gsap.killTweensOf([bar, ...bar.children]);
      gsap.set(bar, { clearProps: "position,left,top,width,x,y" });
      bar.hidden = false;
      if (!animate) {
        gsap.set(bar, { clearProps: "clipPath" });
        gsap.set(bar.children, { clearProps: "opacity,x,scaleX,transformOrigin" });
        return;
      }
      // Grows once the others have started to make room.
      const at = glided || before.size ? 0.15 : 0;
      const grow = gsap.timeline({ delay: at, onComplete: () => gsap.set(bar, { clearProps: "clipPath" }) });
      if (phone.matches) {
        grow.fromTo(fill(bar), { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: GROW, ease: "power3.inOut", clearProps: "scaleX,transformOrigin" })
          .fromTo(texts(bar), { opacity: 0, x: -8 }, { opacity: 1, x: 0, duration: 0.4, stagger: 0.08, ease: "power2.out", clearProps: "opacity,x" }, 0.1);
      } else {
        grow.fromTo(bar, { clipPath: shut() }, { clipPath: whole(), duration: GROW, ease: "power3.inOut" })
          .fromTo(texts(bar), { opacity: 0, x: -8 }, { opacity: 1, x: 0, duration: 0.4, stagger: 0.08, ease: "power2.out", clearProps: "opacity,x" }, GROW * 0.45);
      }
    });

    // The days fade out as the bar sets off and come back new as it lands.
    relabel.forEach((range, id) => {
      const label = bars.get(id).querySelector("[data-sprint-range]");
      swaps.set(id, gsap.timeline({ delay: glideAt, onComplete: () => swaps.delete(id) })
        .to(label, { opacity: 0, duration: 0.15, ease: "none", overwrite: true })
        .call(() => (label.textContent = range))
        .to(label, { opacity: 1, duration: 0.25, ease: "power1.out", clearProps: "opacity" }, GLIDE * 0.6));
    });
    // A swap stopped half way, its days now right: shown again.
    swapped.forEach((id) => {
      if (relabel.has(id) || !shown.has(id)) return;
      gsap.to(bars.get(id).querySelector("[data-sprint-range]"), { opacity: 1, duration: 0.2, overwrite: true, clearProps: "opacity" });
    });

    // Shorter only as the others glide up (at once, the bars on their way
    // stood out of the board, over what is under it: tablet and phone, where
    // the board is no taller than its bars), taller with the room made.
    if (resize) {
      gsap.fromTo(grid, { height: oldHeight }, {
        height: newHeight,
        duration: GLIDE,
        ease: "power3.inOut",
        delay: newHeight < oldHeight ? glideAt : 0,
        clearProps: "height",
      });
    }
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
  // Touch screens have no pointing: a ticked service and its bar light
  // together for a moment.
  const touch = window.matchMedia("(hover: none)");
  const flashes = new Map();
  inputs.forEach((input) => on(input, "change", () => {
    update();
    if (!touch.matches || !input.checked) return;
    clearTimeout(flashes.get(input.value));
    link(input.value, true);
    flashes.set(input.value, setTimeout(() => link(input.value, false), 1200));
  }));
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
    gsap.killTweensOf([figures, grid]);
    swaps.forEach((swap) => swap.kill());
    flashes.forEach((timer) => clearTimeout(timer));
    if (dialog.open) {
      dialog.close();
      if (!leavingPage) startSmoothScroll();
    }
    home.insertBefore(dialog, homeNext?.parentNode === home ? homeNext : null);
  };
}
