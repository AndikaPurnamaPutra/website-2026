import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { getSmoothScroll, startSmoothScroll, stopSmoothScroll } from "./smooth-scroll.js";

// The project page's moving parts (/work/<slug>, src/pages/work/[slug].astro):
// Share, Like, the scroll menu, the laptops' screens and the picture viewer. The tablets are
// static (user, 15 Dec 2026: no longer moved by the scroll). "More <kind>" is the Work
// page's drag row (src/js/work-drag.js).
export function initDetailPage() {
  const page = document.querySelector(".detail");
  if (!page) return () => {};
  const cleanups = [initShare(page), initLike(page), initProgress(page), initLaptops(page), initLightbox(page)];
  return () => cleanups.forEach((cleanup) => cleanup());
}

// Picture viewer (src/components/detail/DetailLightbox.astro; user, 22 Dec
// 2026, after Dribbble's shot viewer; no arrows; the header picture too,
// shown whole, not cut as on the page). A click on a picture, or anywhere on a laptop or tablet, opens it
// at its largest copy as one tall column; zoom (or a click on the picture)
// makes it as wide as the window, keeping the same spot in view.
// Back (a phone's back button or swipe) closes it rather than leaving the
// page: opening adds a history entry at the same address (Barba leaves a
// popstate to the same address alone), and closing it any other way takes
// that entry off again. The pictures are buttons for the keyboard too
// (Enter, space), and the focus goes back to the picture on closing. Where
// the picture fills the width (a phone, zoomed) the buttons are over it:
// they hide while it scrolls down and come back on scrolling up, a tap on
// the picture or a Tab to them (user, 22 Dec 2026).
function initLightbox(page) {
  const dialog = page.querySelector("[data-lightbox]");
  const items = [...page.querySelectorAll("[data-lightbox-item]")];
  if (!dialog || !items.length) return () => {};
  const stage = dialog.querySelector("[data-lightbox-stage]");
  const image = dialog.querySelector("[data-lightbox-image]");
  const zoomButton = dialog.querySelector("[data-lightbox-zoom]");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let closeTimer;
  let opener = null;
  const phone = matchMedia("(max-width: 743.98px)");
  const tools = dialog.querySelector("[data-lightbox-tools]");
  const showTools = (on) => dialog.classList.toggle("is-tools-hidden", !on);
  // The rounding the picture has on the page, grown with it (its own drawn
  // corners grow too), through the zoom as well.
  let pageRadius = 0;
  let pageWidth = 1;
  const fitRadius = () => image.style.setProperty("--lightbox-radius", `${(pageRadius * image.clientWidth) / pageWidth}px`);
  const resizer = new ResizeObserver(fitRadius);
  resizer.observe(image);
  // Hidden after a real scroll down (120px in one direction), back after a
  // little up (40px) or near the top; the zoom's own scrolling (keeping the
  // spot in view) does not count (it hid them as zoom was pressed: user).
  let lastTop = 0;
  let travel = 0;
  let following = false;
  const onStageScroll = () => {
    const top = stage.scrollTop;
    const delta = top - lastTop;
    lastTop = top;
    if (following) return;
    if (!phone.matches && !dialog.classList.contains("is-zoomed")) return showTools(true);
    if (top <= 60) {
      travel = 0;
      return showTools(true);
    }
    travel = Math.sign(delta) === Math.sign(travel) ? travel + delta : delta;
    if (travel > 120) showTools(false);
    else if (travel < -40) showTools(true);
  };

  const zoom = (on) => {
    // The spot in the middle of the window stays there as the column widens.
    const middle = (stage.scrollTop + stage.clientHeight / 2) / (stage.scrollHeight || 1);
    dialog.classList.toggle("is-zoomed", on);
    showTools(true);
    zoomButton.setAttribute("aria-pressed", String(on));
    zoomButton.setAttribute("aria-label", on ? "Zoom out" : "Zoom");
    image.sizes = on ? "100vw" : "(max-width: 743px) 100vw, 74vw";
    // Followed through the width's transition.
    const start = performance.now();
    following = true;
    travel = 0;
    const follow = () => {
      stage.scrollTop = middle * stage.scrollHeight - stage.clientHeight / 2;
      if (performance.now() - start < 550) requestAnimationFrame(follow);
      else requestAnimationFrame(() => (following = false));
    };
    follow();
  };

  const open = (item) => {
    clearTimeout(closeTimer);
    dialog.classList.remove("is-closing", "is-zoomed", "is-tools-hidden");
    zoomButton.setAttribute("aria-pressed", "false");
    zoomButton.setAttribute("aria-label", "Zoom");
    // The copy already loaded on the page first, so something shows at
    // once; the srcset then brings the sharp one.
    image.removeAttribute("srcset");
    image.src = item.currentSrc || item.src;
    image.width = Number(item.getAttribute("width")) || 1;
    image.height = Number(item.getAttribute("height")) || 1;
    image.alt = item.alt;
    image.sizes = "(max-width: 743px) 100vw, 74vw";
    image.srcset = item.srcset;
    opener = item;
    // The header picture is rounded by its frame (.detail-cover).
    pageRadius = parseFloat(getComputedStyle(item.closest(".detail-cover") ?? item).borderTopLeftRadius) || 0;
    pageWidth = item.getBoundingClientRect().width || 1;
    fitRadius();
    if (!dialog.open) {
      // The scroll bar's width, made up while the page is locked (it goes).
      document.documentElement.style.setProperty("--lightbox-bar", `${innerWidth - document.documentElement.clientWidth}px`);
      dialog.showModal();
      stopSmoothScroll();
      if (!history.state?.lightbox) history.pushState({ ...history.state, lightbox: true }, "");
    }
    stage.scrollTop = 0;
    lastTop = 0;
    travel = 0;
  };
  const close = () => {
    if (!dialog.open || dialog.classList.contains("is-closing")) return;
    dialog.classList.add("is-closing");
    // Closed here, not by Back: its history entry taken off (the popstate
    // that follows finds it already closing).
    if (history.state?.lightbox) history.back();
    const done = () => {
      dialog.classList.remove("is-closing");
      dialog.close();
      document.documentElement.style.removeProperty("--lightbox-bar");
      opener?.focus({ preventScroll: true });
    };
    if (reduceMotion) done();
    else closeTimer = setTimeout(done, 250);
  };

  const onPageClick = (event) => {
    if (event.button !== 0) return;
    const item = event.target.closest("[data-lightbox-item]")
      ?? event.target.closest("[data-detail-laptop], [data-detail-tablet]")?.querySelector("[data-lightbox-item]");
    if (item && items.includes(item)) open(item);
  };
  const onPageKey = (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const item = event.target.closest?.("[data-lightbox-item]");
    if (!item || !items.includes(item)) return;
    event.preventDefault();
    open(item);
  };
  // Back while it is open.
  const onPopState = () => {
    if (dialog.open && !history.state?.lightbox) close();
  };
  const onDialogClick = (event) => {
    if (event.target.closest("[data-lightbox-zoom]")) return zoom(!dialog.classList.contains("is-zoomed"));
    // A phone: a tap on the picture brings the buttons back.
    if (event.target === image) return phone.matches ? showTools(true) : zoom(!dialog.classList.contains("is-zoomed"));
    // ×, or beside the picture (the stage around it, the dialog itself).
    if (event.target.closest("[data-lightbox-close]") || event.target === stage || event.target === dialog) close();
  };
  // Esc: the fade-out first.
  const onCancel = (event) => {
    event.preventDefault();
    close();
  };
  const onClose = () => startSmoothScroll();
  const onToolsFocus = () => showTools(true);

  page.addEventListener("click", onPageClick);
  page.addEventListener("keydown", onPageKey);
  window.addEventListener("popstate", onPopState);
  dialog.addEventListener("click", onDialogClick);
  stage.addEventListener("scroll", onStageScroll, { passive: true });
  tools.addEventListener("focusin", onToolsFocus);
  dialog.addEventListener("cancel", onCancel);
  dialog.addEventListener("close", onClose);
  return () => {
    clearTimeout(closeTimer);
    resizer.disconnect();
    page.removeEventListener("click", onPageClick);
    page.removeEventListener("keydown", onPageKey);
    window.removeEventListener("popstate", onPopState);
    dialog.removeEventListener("click", onDialogClick);
    stage.removeEventListener("scroll", onStageScroll);
    tools.removeEventListener("focusin", onToolsFocus);
    dialog.removeEventListener("cancel", onCancel);
    dialog.removeEventListener("close", onClose);
    if (dialog.open) dialog.close();
    document.documentElement.style.removeProperty("--lightbox-bar");
  };
}

// Laptop (src/scss/pages/_detail.scss): the screen is drawn at the photo's
// 1440 size and scaled to the block's width.
function initLaptops(page) {
  const laptops = page.querySelectorAll("[data-detail-laptop]");
  if (!laptops.length) return () => {};
  const observer = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) target.style.setProperty("--laptop-scale", contentRect.width / 1440);
  });
  laptops.forEach((laptop) => observer.observe(laptop));
  return () => observer.disconnect();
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

// Scroll menu: nine ticks for the project, from the page's top to where
// "More" comes in at the window's bottom (not the end of the scroll: user,
// 22 Dec 2026; it ran through More and the footer before); the nearest to
// where it is now is marked, and a click goes to its place. It fades away
// once More is well in view, and back on the way up.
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
  const more = page.querySelector(".detail-more");
  const trigger = ScrollTrigger.create({
    trigger: page,
    start: "top top",
    // The last tick as the project's last block is all in view (More's top
    // at the window's bottom); a page without More, to the end of the
    // scroll.
    ...(more ? { endTrigger: more, end: "top bottom" } : { end: "max" }),
    onUpdate: update,
  });
  // Past More's coming in it stays away, the footer too (a toggle with an
  // end let it back at the very end of the scroll).
  const away = more && ScrollTrigger.create({
    trigger: more,
    start: "top 60%",
    onEnter: () => menu.classList.add("is-away"),
    onLeaveBack: () => menu.classList.remove("is-away"),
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
  // Dark over the tablet's and the laptop's sections and window-wide pictures
  // (Figma 2587:15200): while the section is behind the menu, in the
  // window's middle.
  const darks = [...page.querySelectorAll("[data-detail-tablet], [data-detail-laptop], [data-detail-full]")].map((section) => {
    return ScrollTrigger.create({
      trigger: section,
      start: "top center",
      end: "bottom center",
      onToggle: (self) => menu.classList.toggle("is-on-dark", self.isActive),
    });
  });
  menu.addEventListener("click", onClick);
  return () => {
    darks.forEach((dark) => dark.kill());
    menu.classList.remove("is-on-dark", "is-away");
    away?.kill();
    menu.removeEventListener("click", onClick);
    ScrollTrigger.removeEventListener("refresh", update);
    trigger.kill();
  };
}
