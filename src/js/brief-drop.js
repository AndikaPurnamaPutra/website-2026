import gsap from "gsap";
import { BRIEF_EMAIL, nextMonday } from "../data/brief.js";
import { startSmoothScroll, stopSmoothScroll } from "./smooth-scroll.js";

// Brief (Figma 2478:1218 → 1257 → 1335 → 1296 → 1385; user, 7 Dec 2026):
// the project brief card is dragged into the envelope (tapped on touch
// screens, or sent from its "drag me" button or with Enter in a field). It
// straightens over the envelope, shrinks, slides in behind the front, the
// flap folds down and "Sent to OWW" is stamped on it; then the visitor's
// email app opens with the brief as the email (mailto, so the browser asks
// which app, Figma 1385). The envelope opens again a while later, the card
// back in its place, to send another.
// Let go anywhere else, the card goes back to its place.
// To fill it in (user, 7 Dec 2026), a click or tap on a field (or its label)
// brings the card to the middle of the screen, straight and larger, over the
// page dimmed and blurred, the scroll held, until a click beside it, Esc or
// Enter in the last field (user: no Done button); then it goes back to its place, to be
// dragged (tapped) in.
// The next sprint's Monday is set to the visitor's day (the build's until
// then).
const RESET = 4000; // ms the envelope stays closed
const ASK = 15000; // ms it stays closed while the "Open your email app" button shows
const MOVE = 4; // px a press moves before it is a drag
// The card in the envelope (Figma 1257/1335), in envelope units (460 wide):
// its width there (206) and its middle once in (340). Before it goes in it
// is held above the opening, its lower edge at MOUTH, where the pocket's
// sloping edges are still below its corners: going behind the pocket then
// hides nothing at once, the pocket covers it as it slides down.
const SMALL = 206;
const IN_Y = 340;
const MOUTH = 262;
const TILT_PER_SPEED = 6; // ° of sway per px/ms while carried
const SWAY = 10; // ° at most
const FOCUS_SCALE = 1.25; // the card's size while filled in, at most (1.5 was too large; user)
const FOCUS_EDGE = 16; // px kept free around it

export function initBriefDrop() {
  const section = document.querySelector("[data-brief]");
  const card = section?.querySelector("[data-brief-card]");
  const stage = section?.querySelector("[data-brief-stage]");
  if (!section || !card || !stage) return () => {};

  const flap = stage.querySelector("[data-envelope-flap]");
  const stamp = stage.querySelector("[data-envelope-stamp]");
  const status = section.querySelector("[data-brief-status]");
  const openLink = section.querySelector("[data-brief-open]");
  const date = section.querySelector("[data-brief-date]");
  const monday = nextMonday();
  if (date) {
    date.textContent = monday.label;
    date.dateTime = monday.iso;
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = window.matchMedia("(max-width: 1023.98px)");
  const touch = window.matchMedia("(hover: none)");
  const tilt = () => (narrow.matches ? -4 : -12); // as in _brief.scss
  const veil = stage.querySelector("[data-brief-veil]");
  const content = section.querySelector(".brief__inner");

  gsap.set(stamp, { xPercent: -50, yPercent: -50, rotation: -15.72, autoAlpha: 0 });

  let busy = false; // sending or sent
  let timeline;
  let reset = 0;

  const value = (name) => card.elements[name]?.value.trim() ?? "";
  const mailto = () => {
    const company = value("company");
    const subject = company ? `Project brief: ${company}` : "Project brief";
    const body = [
      "Hi OWW,",
      "",
      "Here is our brief:",
      "",
      `Company: ${company || "-"}`,
      `Need: ${value("need") || "-"}`,
      `Deadline: ${value("deadline") || "-"}`,
      `Vibe: ${value("vibe") || "-"}`,
      "",
      `Could the sprint start on ${monday.label}?`,
      "",
    ].join("\n");
    return `mailto:${BRIEF_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  // The card's place for a point of the envelope, as x/y from its own.
  const toward = ({ x, y }) => {
    const unit = stage.offsetWidth / 460;
    return {
      x: x * unit - (card.offsetLeft + card.offsetWidth / 2),
      y: y * unit - (card.offsetTop + card.offsetHeight / 2),
    };
  };

  const open = () => {
    busy = false;
    gsap.set(card, { clearProps: "zIndex" });
    status.textContent = "";
    asking(false);
  };

  // The card above the opening and in the envelope, as x/y, and its scale.
  const drop = () => {
    const unit = stage.offsetWidth / 460;
    const scale = (SMALL * unit) / card.offsetWidth;
    const half = (card.offsetHeight * scale) / 2 / unit;
    return { unit, scale, above: toward({ x: 230, y: MOUTH - half }), inside: toward({ x: 230, y: IN_Y }) };
  };

  // In one movement (user, 7 Dec 2026: step by step, then halting, the
  // envelope bobbing, the flap odd): the card goes to the opening while it
  // straightens and shrinks, its shadow closing in, and on down into the
  // pocket without a stop (dropped below the opening it rises first, an arc
  // as when tossed: slowing to its top, then down); behind the pocket once
  // its lower edge is at the opening, so nothing of it vanishes at once. The
  // flap folds toward the viewer, as a real one, shading a little while it
  // stands up, and over the pocket from there; the card inside dims in its
  // shadow. Then the stamp, and the email app. The envelope itself stays
  // still.
  // The "Open your email app" button, shown and in the tab order, or not.
  function asking(on) {
    section.classList.toggle("is-asking", on);
    openLink.tabIndex = on ? 0 : -1;
    // Next frame: hidden until the class shows it, it could not take focus.
    if (on) requestAnimationFrame(() => openLink.focus({ preventScroll: true }));
  }
  // Clicked, it opens the email app (a link); the envelope opens again a
  // little later, as after an email app opened on its own.
  const onOpen = () => {
    status.textContent = "Brief sent. Your email app is opening.";
    window.clearTimeout(reset);
    reset = window.setTimeout(close, RESET);
    window.setTimeout(() => asking(false), 300);
  };

  // Over the pocket from edge-on, behind the card before.
  const overPocket = () => {
    flap.style.zIndex = gsap.getProperty(flap, "rotationX") <= -90 ? 5 : "";
  };

  const send = () => {
    if (busy) return;
    busy = true;
    document.activeElement?.blur?.();
    stage.classList.remove("is-over");
    card.classList.add("is-going");
    const { unit, scale, above, inside } = drop();
    // Browsers open the email app only shortly after a press or a key (in
    // Chrome 5 s, counted from the mouse button going down, not up; less in
    // Safari): after a long drag and the animation that time may be over,
    // and nothing opened (user, 7 Dec 2026). Then a button does it.
    const done = () => {
      const href = mailto();
      openLink.href = href;
      if (navigator.userActivation && !navigator.userActivation.isActive) {
        status.textContent = "Your brief is ready. Open your email app to send it.";
        asking(true);
        reset = window.setTimeout(close, ASK);
        return;
      }
      status.textContent = "Brief sent. Your email app is opening.";
      window.location.href = href;
      reset = window.setTimeout(close, RESET);
    };

    timeline?.kill();
    gsap.killTweensOf(card);
    const from = gsap.getProperty(card, "y");
    const rise = from > above.y; // below the opening: up first
    // Times of the two stretches; falling all the way, in proportion to
    // their lengths, so the speed runs on from one to the other.
    const fall = inside.y - above.y;
    const first = rise ? 0.55 : Math.max(0.35, (0.95 * (above.y - from)) / (above.y - from + fall));
    const second = rise ? 0.6 : 0.95 - first;

    timeline = gsap
      .timeline({ onComplete: done })
      // The perspective set before the turn: in the tween it rose from 0
      // with the angle, and the flap was thrown out of shape.
      .set(flap, { transformPerspective: 600 * unit }, 0)
      // Straight and small before it reaches the opening: still larger when
      // it went behind the pocket, its corners were cut off at once.
      .to(card, { x: above.x, rotation: 0, scale, duration: first * 0.8, ease: "power2.inOut" }, 0)
      .to(card, { y: above.y, duration: first, ease: rise ? "power2.out" : "power1.in" }, 0)
      .set(card, { zIndex: 3 }, first)
      .to(card, { y: inside.y, duration: second, ease: rise ? "power2.inOut" : "power1.out" }, first)
      // One turn, toward the viewer (its tip nearer, larger, on the way),
      // over the pocket from edge-on; shaded most while it stands up.
      .to(flap, { rotationX: -180, duration: 0.7, ease: "sine.inOut", onUpdate: overPocket }, ">-0.1")
      .to(flap, { "--shade": 1, duration: 0.35, ease: "sine.inOut", yoyo: true, repeat: 1 }, "<")
      .to(card, { "--shade": 1, duration: 0.35, ease: "power1.in" }, "<0.35")
      // Out of sight now; along the flap's edges its corners showed through.
      .set(card, { autoAlpha: 0 })
      .fromTo(
        stamp,
        { autoAlpha: 0, scale: 1.6, rotation: -22 },
        { autoAlpha: 1, scale: 1, rotation: -15.72, duration: 0.24, ease: "power3.in", immediateRender: false },
        "+=0.1",
      )
      .to({}, { duration: 0.3 });
    if (reduceMotion.matches) timeline.progress(1);
  };

  // Opens again: the stamp lifts, the flap opens, the card slides up out of
  // the pocket and back to its place.
  function close() {
    const finish = () => {
      gsap.set(card, { clearProps: "transform,zIndex,opacity,visibility,--shade" });
      gsap.set(flap, { clearProps: "transform,zIndex,--shade" });
      gsap.set(stamp, { autoAlpha: 0 });
      card.classList.remove("is-going");
      open();
    };
    timeline?.kill();
    if (reduceMotion.matches) return finish();
    const { above } = drop();
    timeline = gsap
      .timeline({ onComplete: finish })
      .to(stamp, { autoAlpha: 0, scale: 0.94, duration: 0.25, ease: "power1.out" })
      .set(card, { autoAlpha: 1 })
      .to(flap, { rotationX: 0, duration: 0.6, ease: "sine.inOut", onUpdate: overPocket })
      .to(flap, { "--shade": 1, duration: 0.3, ease: "sine.inOut", yoyo: true, repeat: 1 }, "<")
      .to(card, { "--shade": 0, duration: 0.5, ease: "power1.out" }, "<")
      .to(card, { y: above.y, duration: 0.45, ease: "power2.inOut" }, "-=0.15")
      .set(card, { zIndex: 6 })
      .add(() => card.classList.remove("is-going"))
      .to(card, { x: 0, y: 0, rotation: tilt(), scale: 1, duration: 0.65, ease: "power2.out" });
  }

  // Filling in, centred on the screen.
  let focused = false;
  let shift = "";
  const inputs = [...card.querySelectorAll("input")];
  const hold = (event) => {
    if (!card.contains(event.target)) event.preventDefault();
  };
  const onKey = (event) => {
    if (event.key === "Escape") unfocus();
  };
  const focus = () => {
    if (focused || busy) return;
    focused = true;
    gsap.killTweensOf(card);
    // The veil is fixed to the screen only without the transform the
    // content keeps from its entry (src/js/motto-scroll.js); the scroll is
    // held meanwhile, so the entry does not put it back.
    shift = content.style.transform;
    content.style.transform = "none";
    // Held in the middle (src/js/motto-scroll.js), the section itself has a
    // transform from its pin, which the veil is then fixed to: it is placed
    // over the screen by hand (the scroll is held, so it stays there).
    if (veil) {
      const pinned = getComputedStyle(section).transform !== "none";
      const box = section.getBoundingClientRect();
      Object.assign(veil.style, pinned
        ? { inset: "auto", top: `${-box.top}px`, left: `${-box.left}px`, width: `${window.innerWidth}px`, height: `${window.innerHeight}px` }
        : { inset: "", top: "", left: "", width: "", height: "" });
    }
    section.classList.add("is-focusing", "is-veiled");
    document.body.classList.add("is-brief-open");
    card.classList.add("is-focused");
    stopSmoothScroll();
    window.addEventListener("wheel", hold, { passive: false });
    window.addEventListener("touchmove", hold, { passive: false });
    window.addEventListener("keydown", onKey);

    // Larger by its own unit (--zoom), not scaled: the text is laid out at
    // each size, sharp all along (scaled, it was blurred, then snapped
    // sharp). It grows from its top left corner; x/y keep its middle on the
    // way to the screen's.
    const rect = card.getBoundingClientRect();
    const width = card.offsetWidth;
    const height = card.offsetHeight;
    const left = rect.left + rect.width / 2 - gsap.getProperty(card, "x") - width / 2;
    const top = rect.top + rect.height / 2 - gsap.getProperty(card, "y") - height / 2;
    const zoom = Math.max(
      1,
      Math.min(FOCUS_SCALE, (window.innerWidth - 2 * FOCUS_EDGE) / width, (window.innerHeight - 2 * FOCUS_EDGE) / height),
    );
    // Phones: near the top, above the keyboard.
    const middle = touch.matches && narrow.matches ? FOCUS_EDGE * 2 + (height * zoom) / 2 : window.innerHeight / 2;
    gsap.to(card, {
      x: window.innerWidth / 2 - (left + (width * zoom) / 2),
      y: middle - (top + (height * zoom) / 2),
      rotation: 0,
      scale: 1,
      "--zoom": zoom,
      duration: reduceMotion.matches ? 0 : 0.55,
      ease: "power3.inOut",
    });
  };
  const release = () => {
    window.removeEventListener("wheel", hold);
    window.removeEventListener("touchmove", hold);
    window.removeEventListener("keydown", onKey);
    document.body.classList.remove("is-brief-open");
    startSmoothScroll();
  };
  function unfocus() {
    if (!focused) return;
    focused = false;
    if (card.contains(document.activeElement)) document.activeElement.blur();
    card.classList.remove("is-focused");
    section.classList.remove("is-veiled");
    release();
    gsap.to(card, {
      x: 0,
      y: 0,
      rotation: tilt(),
      scale: 1,
      "--zoom": 1,
      duration: reduceMotion.matches ? 0 : 0.5,
      ease: "power3.inOut",
      onComplete: () => {
        gsap.set(card, { clearProps: "transform,--zoom" });
        section.classList.remove("is-focusing");
        content.style.transform = shift;
      },
    });
  }
  const onFocusIn = (event) => {
    if (event.target.matches("input")) focus();
  };
  // Tabbing on out of the card: done.
  const onFocusOut = (event) => {
    if (focused && event.relatedTarget && !card.contains(event.relatedTarget)) unfocus();
  };

  // Dragging (a mouse or pen; touch screens tap). The card is lifted (larger,
  // its shadow further), trails the pointer a little and sways with its
  // speed, as paper carried by a corner; the envelope lightens while the
  // card is over it.
  let press = null;
  let dragged = false;
  let follow = null;
  let calm = 0;
  const overEnvelope = () => {
    const box = stage.getBoundingClientRect();
    const rect = card.getBoundingClientRect();
    const mx = rect.left + rect.width / 2;
    const my = rect.top + rect.height / 2;
    return mx > box.left && mx < box.right && my > box.top && my < box.bottom;
  };
  const onDown = (event) => {
    if (busy || focused || touch.matches || event.pointerType === "touch" || event.button !== 0) return;
    if (event.target.closest("input")) return;
    event.preventDefault();
    gsap.killTweensOf(card);
    press = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      last: { x: event.clientX, t: event.timeStamp },
      from: { x: gsap.getProperty(card, "x"), y: gsap.getProperty(card, "y") },
      sway: 0,
    };
    dragged = false;
    card.setPointerCapture(event.pointerId);
    // Lifted as soon as it is pressed, not at the first move.
    card.classList.add("is-dragging");
    gsap.to(card, { scale: 1.04, duration: 0.25, ease: "power2.out" });
  };
  const onMove = (event) => {
    if (!press || event.pointerId !== press.id) return;
    const dx = event.clientX - press.x;
    const dy = event.clientY - press.y;
    if (!dragged) {
      if (Math.hypot(dx, dy) < MOVE) return;
      dragged = true;
      follow = {
        x: gsap.quickTo(card, "x", { duration: 0.18, ease: "power3" }),
        y: gsap.quickTo(card, "y", { duration: 0.18, ease: "power3" }),
        rotation: gsap.quickTo(card, "rotation", { duration: 0.4, ease: "power2" }),
      };
      follow.rotation(0);
    }
    follow.x(press.from.x + dx);
    follow.y(press.from.y + dy);
    // Its speed smoothed over the last moves: from one event alone the sway
    // jittered.
    const speed = (event.clientX - press.last.x) / Math.max(event.timeStamp - press.last.t, 8);
    press.last = { x: event.clientX, t: event.timeStamp };
    press.sway = press.sway * 0.75 + speed * 0.25;
    follow.rotation(Math.max(-SWAY, Math.min(SWAY, press.sway * TILT_PER_SPEED)));
    clearTimeout(calm);
    calm = setTimeout(() => follow?.rotation(0), 90);
    stage.classList.toggle("is-over", overEnvelope());
  };
  const home = () =>
    gsap.to(card, {
      x: 0,
      y: 0,
      rotation: tilt(),
      scale: 1,
      duration: 0.7,
      ease: "back.out(1.3)",
      onComplete: () => gsap.set(card, { clearProps: "transform" }),
    });
  // A drag's own click (on the "drag me" button it would send) is dropped;
  // cleared after, in case the browser sends none.
  let swallow = false;
  const onUp = (event) => {
    if (!press || event.pointerId !== press.id) return;
    press = null;
    clearTimeout(calm);
    card.classList.remove("is-dragging");
    stage.classList.remove("is-over");
    if (!dragged) {
      // Pressed only: set down again (and on its way back, if it was).
      if (gsap.getProperty(card, "x") || gsap.getProperty(card, "y")) home();
      else gsap.to(card, { scale: 1, duration: 0.3, ease: "power2.out" });
      return;
    }
    dragged = false;
    follow = null;
    swallow = true;
    window.setTimeout(() => (swallow = false), 0);
    // Dropped with its middle over the envelope: in it goes (not when the
    // browser cancelled the drag).
    const over = overEnvelope();
    gsap.killTweensOf(card);
    if (event.type === "pointerup" && over) send();
    else home();
  };
  const onClick = (event) => {
    if (swallow) {
      swallow = false;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (focused) return;
    // Touch screens: a tap on the card sends it, but not on a field or its
    // label (a label's tap is for typing).
    if ((touch.matches || event.pointerType === "touch") && !event.target.closest("label, button")) send();
  };
  // Enter: while filling in, on to the next field, finished after the last;
  // otherwise it sends.
  const onSubmit = (event) => {
    event.preventDefault();
    if (!focused) return send();
    const next = inputs[inputs.indexOf(document.activeElement) + 1];
    if (next) next.focus();
    else unfocus();
  };

  card.addEventListener("pointerdown", onDown);
  card.addEventListener("pointermove", onMove);
  card.addEventListener("pointerup", onUp);
  card.addEventListener("pointercancel", onUp);
  card.addEventListener("click", onClick, true);
  card.addEventListener("submit", onSubmit);
  card.addEventListener("focusin", onFocusIn);
  openLink.addEventListener("click", onOpen);
  card.addEventListener("focusout", onFocusOut);
  veil?.addEventListener("click", unfocus);

  return () => {
    if (focused) {
      release();
      content.style.transform = shift;
    }
    section.classList.remove("is-focusing", "is-veiled");
    veil?.removeAttribute("style");
    card.classList.remove("is-focused");
    card.removeEventListener("focusin", onFocusIn);
    openLink.removeEventListener("click", onOpen);
    section.classList.remove("is-asking");
    card.removeEventListener("focusout", onFocusOut);
    veil?.removeEventListener("click", unfocus);
    window.clearTimeout(reset);
    clearTimeout(calm);
    timeline?.kill();
    gsap.killTweensOf([card, flap, stamp]);
    gsap.set([card, flap, stamp], { clearProps: "all" });
    card.classList.remove("is-dragging", "is-going");
    stage.classList.remove("is-over");
    card.removeEventListener("pointerdown", onDown);
    card.removeEventListener("pointermove", onMove);
    card.removeEventListener("pointerup", onUp);
    card.removeEventListener("pointercancel", onUp);
    card.removeEventListener("click", onClick, true);
    card.removeEventListener("submit", onSubmit);
  };
}
