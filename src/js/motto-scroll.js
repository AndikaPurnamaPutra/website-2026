import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { designPx } from "./design-px.js";
import { createTextInk } from "./text-ink.js";

// Motto (Figma 2478:645 → 762, 2478:889 → 1174; user, 7 Dec 2026): held on
// the screen by the scroll, in screens of scrolling:
//   motto 1 with its things scattered (they can be thrown) → the scroll
//   tidies them into rows, the motto moves up, its accent inks to black
//   → a rest → motto 1 leaves upward, motto 2 comes in, its polaroids slide
//   in from the sides → scattered (thrown) → tidied → a rest → the page
//   scrolls on to the footer.
// Thrown (user: slide and bounce, phones too): a thing follows the pointer,
// tilting with its speed; let go, it slides on, slowing down, bounces softly
// off the screen's edges and turns a little with the throw. Things may lie
// over each other; the last one taken lies on top. Tidying takes each from
// wherever it was thrown; scrolling back up puts it back there.
// The timing and the motion are not in Figma.
const HOLD = 0.4; // scattered, before the scroll starts tidying
const TIDY = 0.85; // tidying
const REST = 0.3; // tidied, before going on
// Motto 1 out, motto 2 in. Each change takes about a screen of scrolling
// (at 0.65 and 0.7 it went by too quickly to be enjoyed: user, 7 Dec 2026,
// motto 2's polaroids most of all; at 1.3 and 1 it felt long).
const SWITCH = 1.1;
const TIDY_1 = HOLD;
const SWITCH_AT = TIDY_1 + TIDY + REST;
const TIDY_2 = SWITCH_AT + SWITCH + HOLD;
const LENGTH = TIDY_2 + TIDY + REST;

// The scene catches up with the scroll at this rate per second, like the
// 0.7s scrub of the other scroll scenes (3, over a second, felt heavy; user).
const FOLLOW = 5;
const FRICTION = 2.6; // per second: a throw at 1000px/s slides about 380px
const BOUNCE = 0.5; // speed kept off an edge
const SPIN = 0.05; // degrees per second of turn per px/s of sideways speed
const TILT = 1 / 70; // degrees of tilt per px/s while carried
const MAX_TILT = 12;
const LIFT = 1.04; // scale while carried
const TALL = 0.85; // screens narrower than this (width / height) use the tall scatter
const BRIEF_HOLD = 0.6; // screens of scroll Brief is held in the middle before Motto

const clamp01 = (value) => Math.min(Math.max(value, 0), 1);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2); // power3.inOut
const lerp = (a, b, t) => a + (b - a) * t;

export function initMottoScroll() {
  const section = document.querySelector("[data-motto]");
  if (!section) return () => {};

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wrapper = section.closest("[data-tone-shift]");
  const milestone = wrapper?.querySelector(".milestone__inner");
  const brief = wrapper?.querySelector("[data-brief]");
  const grain = wrapper?.querySelector("[data-tone-grain]");
  const stage = section.querySelector("[data-motto-stage]");
  const hint = section.querySelector("[data-motto-hint]");

  // Reduced motion: both mottos tidied, one under the other (the CSS
  // without JS), on the light the wrapper keeps out of it.
  if (reduceMotion) return () => {};

  const scenes = [...section.querySelectorAll("[data-motto-scene]")].map((el) => ({
    el,
    text: el.querySelector("[data-motto-text]"),
    // Grey while scattered; inks to black, letter by letter, once the things
    // are half tidied, and goes back to grey if they are scattered again
    // (user, 8 Dec 2026; was Figma's gradient): src/js/text-ink.js.
    accents: [...el.querySelectorAll("[data-motto-accent]")].map(createTextInk),
    // Motto 2's "Schedule a call": comes up with the scroll as its things
    // close in (user, 9 Dec 2026: timed on its own it was out of step with
    // the scene).
    cta: el.querySelector("[data-motto-cta]"),
    loose: false,
    textShift: 0,
    things: [...el.querySelectorAll("[data-motto-thing]")].map((thing) => ({
      el: thing,
      scatter: JSON.parse(thing.dataset.scatter),
      scale: Number(thing.dataset.scale) || 1,
      ruler: thing.classList.contains("motto-thing--ruler"),
      // Measured: the tidy centre and size; the scattered centre.
      home: { x: 0, y: 0, w: 0, h: 0 },
      spot: { x: 0, y: 0, r: 0 },
      // Thrown: the offset from its scattered place, and its motion.
      ox: 0,
      oy: 0,
      or: 0,
      vx: 0,
      vy: 0,
      vr: 0,
      tilt: 0,
      tiltTo: 0,
      lift: 1,
      drag: null,
      moved: false,
    })),
  }));
  const things = scenes.flatMap((scene) => scene.things);
  section.classList.add("is-enhanced");

  let width = 0;
  let height = 0;
  // Short screens (user, 10 Dec 2026): a tidied motto is centred on the
  // screen, so where it is taller than the room between the top and the hint
  // (844 × 390, 740 × 360, 1280 × 480: motto 2's eyebrow went off the top,
  // "Scroll down" over its button) --fit (_motto.scss) shrinks its text,
  // things and button together, just as much as needed, down to FIT_MIN.
  // Laid-out boxes, read before the things are measured.
  const FIT_MIN = 0.6;
  const FIT_STEP = 0.02;
  const FIT_MARGIN = 16;
  const fitScenes = () => {
    const below = hint ? height - hint.offsetTop + FIT_MARGIN : FIT_MARGIN;
    // Centred: the room is twice the smaller half.
    const room = 2 * Math.min(height / 2 - FIT_MARGIN, height / 2 - below);
    scenes.forEach(({ el }) => {
      el.style.removeProperty("--fit");
      const tall = () => {
        const kids = [...el.children];
        const top = Math.min(...kids.map((kid) => kid.offsetTop));
        const bottom = Math.max(...kids.map((kid) => kid.offsetTop + kid.offsetHeight));
        return bottom - top > room;
      };
      let fit = 1;
      while (tall() && fit > FIT_MIN) {
        fit = Math.max(FIT_MIN, fit - FIT_STEP);
        el.style.setProperty("--fit", fit.toFixed(2));
      }
    });
  };
  // Each thing's tidy place (the layout in CSS) and scattered place (data,
  // % of the screen), and the motto's place scattered: centred on the screen.
  const measure = () => {
    const box = section.getBoundingClientRect();
    width = box.width;
    height = box.height;
    fitScenes();
    const set = width / height < TALL ? "tall" : "wide";
    scenes.forEach((scene) => {
      const transforms = [scene.el, scene.text, ...scene.things.map((t) => t.el)].map((el) => el.style.transform);
      [scene.el, scene.text, ...scene.things.map((t) => t.el)].forEach((el) => (el.style.transform = "none"));
      const sceneBox = scene.el.getBoundingClientRect();
      const textBox = scene.text.getBoundingClientRect();
      scene.textShift = height / 2 - (textBox.top - sceneBox.top + textBox.height / 2);
      scene.things.forEach((thing) => {
        const r = thing.el.getBoundingClientRect();
        thing.home = { x: r.left - sceneBox.left + r.width / 2, y: r.top - sceneBox.top + r.height / 2, w: r.width, h: r.height };
        const [x, y, rotation] = thing.scatter[set];
        thing.spot = { x: (x / 100) * width, y: (y / 100) * height, r: rotation };
        if (thing.moved) keepInside(thing);
      });
      [scene.el, scene.text, ...scene.things.map((t) => t.el)].forEach((el, i) => (el.style.transform = transforms[i]));
    });
    dirty = true;
  };

  // Half the thing's bounding box at its current turn and size.
  const reach = (thing) => {
    const angle = ((thing.spot.r + thing.or + thing.tilt) * Math.PI) / 180;
    const cos = Math.abs(Math.cos(angle));
    const sin = Math.abs(Math.sin(angle));
    const s = thing.scale * thing.lift;
    return { x: ((thing.home.w * cos + thing.home.h * sin) * s) / 2, y: ((thing.home.w * sin + thing.home.h * cos) * s) / 2 };
  };
  // Inside the screen; returns which edges it was pushed off.
  const keepInside = (thing) => {
    const half = reach(thing);
    const x = thing.spot.x + thing.ox;
    const y = thing.spot.y + thing.oy;
    const nx = Math.min(Math.max(x, half.x), Math.max(width - half.x, half.x));
    const ny = Math.min(Math.max(y, half.y), Math.max(height - half.y, half.y));
    thing.ox += nx - x;
    thing.oy += ny - y;
    return { x: nx !== x ? Math.sign(nx - x) : 0, y: ny !== y ? Math.sign(ny - y) : 0 };
  };

  // Where the scroll has the scene (timeline time, in screens), followed
  // softly by now.
  let target = 0;
  let now = 0;
  let dirty = true;
  let tidyHint = null;
  const render = () => {
    const tidy1 = ease(clamp01((now - TIDY_1) / TIDY));
    // Motto 1 is gone before motto 2's text comes in; motto 2's polaroids
    // are already on their way.
    const leave = ease(clamp01((now - SWITCH_AT) / (SWITCH * 0.45)));
    const enter = ease(clamp01((now - SWITCH_AT - SWITCH * 0.45) / (SWITCH * 0.55)));
    // Motto 2's polaroids glide in ahead of its text, easing in and out
    // (an ease-out started them off too fast; user).
    const come = ease(clamp01((now - SWITCH_AT - SWITCH * 0.15) / (SWITCH * 0.75)));
    const swap = (leave + enter) / 2;
    const tidy2 = ease(clamp01((now - TIDY_2) / TIDY));
    const states = [
      { tidy: tidy1, enter: 1, come: 1, leave },
      { tidy: tidy2, enter, come, leave: 0 },
    ];
    scenes.forEach((scene, index) => {
      const { tidy, enter, come, leave } = states[index];
      const shown = come > 0 && leave < 1;
      scene.el.style.visibility = shown ? "" : "hidden";
      if (!shown) return;
      // Leaving: up and out; coming in: the text rises in once the things
      // are on their way.
      scene.el.style.opacity = String(1 - leave);
      scene.el.style.transform = leave ? `translate3d(0, ${(-0.12 * height * leave).toFixed(2)}px, 0)` : "";
      const textIn = clamp01((enter - 0.35) / 0.65);
      scene.text.style.opacity = String(textIn);
      scene.text.style.transform = `translate3d(0, ${(scene.textShift * (1 - tidy) + 40 * designPx() * (1 - textIn)).toFixed(2)}px, 0)`;
      scene.accents.forEach((accent) => {
        if (tidy > 0.5 !== accent.shown) tidy > 0.5 ? accent.reveal() : accent.hide();
      });
      if (scene.cta) {
        // Over the last 45% of the tidying, rising 40 as it comes.
        const ctaIn = clamp01((tidy - 0.55) / 0.45);
        scene.cta.style.visibility = ctaIn > 0 ? "" : "hidden";
        scene.cta.style.opacity = ctaIn.toFixed(3);
        scene.cta.style.transform = ctaIn < 1 ? `translate3d(0, ${(40 * designPx() * (1 - ctaIn)).toFixed(2)}px, 0)` : "";
      }
      scene.things.forEach((thing) => {
        // Coming in from outside the screen, along the line from the centre
        // to its place, turning as it comes.
        let inX = 0;
        let inY = 0;
        let inR = 0;
        if (come < 1) {
          const dx = thing.spot.x - width / 2;
          const dy = thing.spot.y - height / 2;
          const length = Math.hypot(dx, dy) || 1;
          const far = (1 - come) * Math.max(width, height) * 0.6;
          inX = (dx / length) * far;
          inY = (dy / length) * far;
          inR = (1 - come) * 40 * Math.sign(thing.spot.r || 1);
        }
        const x = lerp(thing.spot.x + thing.ox + inX - thing.home.x, 0, tidy);
        const y = lerp(thing.spot.y + thing.oy + inY - thing.home.y, 0, tidy);
        const rotation = lerp(thing.spot.r + thing.or + thing.tilt + inR, 0, tidy);
        const scale = lerp(thing.scale, 1, tidy) * thing.lift;
        thing.el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rotation.toFixed(3)}deg) scale(${scale.toFixed(4)})`;
        // The ruler is at 70% tidied (Figma 2478:762).
        if (thing.ruler) thing.el.style.opacity = String(lerp(1, 0.7, tidy));
      });
      // Throwable while scattered and fully in.
      const loose = tidy < 0.01 && enter > 0.99 && leave < 0.01;
      if (loose !== scene.loose) {
        scene.loose = loose;
        scene.el.classList.toggle("is-loose", loose);
        // Tidying: what is carried is let go, what slides stops.
        if (!loose)
          scene.things.forEach((thing) => {
            drop(thing);
            thing.vr = 0;
          });
      }
    });
    // "Scroll down" once a motto is tidied, the play hint while scattered.
    const tidied = swap < 0.5 ? tidy1 > 0.5 : tidy2 > 0.5;
    if (tidied !== tidyHint) {
      tidyHint = tidied;
      hint?.classList.toggle("is-tidy", tidied);
    }
  };

  // Throwing ---------------------------------------------------------------
  let top = 10; // the last thing taken lies on top
  const sceneOf = (thing) => scenes.find((scene) => scene.things.includes(thing));
  const drop = (thing) => {
    const drag = thing.drag;
    if (!drag) return;
    thing.drag = null;
    try {
      thing.el.releasePointerCapture(drag.id);
    } catch {
      // Already released.
    }
    thing.el.classList.remove("is-held");
    thing.vx = thing.vy = 0;
    thing.or += thing.tilt;
    thing.tilt = thing.tiltTo = 0;
  };
  const onDown = (event) => {
    const el = event.currentTarget;
    const thing = things.find((t) => t.el === el);
    if (!thing || !sceneOf(thing).loose || event.button > 0 || thing.drag) return;
    event.preventDefault();
    el.setPointerCapture(event.pointerId);
    thing.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, ox: thing.ox, oy: thing.oy, at: event.timeStamp, last: event.timeStamp };
    thing.vx = thing.vy = thing.vr = 0;
    thing.moved = true;
    el.style.zIndex = String(++top);
    el.classList.add("is-held");
  };
  const onMove = (event) => {
    const thing = things.find((t) => t.el === event.currentTarget);
    const drag = thing?.drag;
    if (!drag || event.pointerId !== drag.id) return;
    const px = thing.spot.x + thing.ox;
    const py = thing.spot.y + thing.oy;
    thing.ox = drag.ox + event.clientX - drag.x;
    thing.oy = drag.oy + event.clientY - drag.y;
    keepInside(thing);
    // Speed, smoothed over the last moves.
    const dt = Math.max((event.timeStamp - drag.last) / 1000, 1 / 240);
    drag.last = event.timeStamp;
    const vx = (thing.spot.x + thing.ox - px) / dt;
    const vy = (thing.spot.y + thing.oy - py) / dt;
    thing.vx = thing.vx * 0.6 + vx * 0.4;
    thing.vy = thing.vy * 0.6 + vy * 0.4;
    thing.tiltTo = Math.max(-MAX_TILT, Math.min(MAX_TILT, thing.vx * TILT));
    dirty = true;
  };
  const onUp = (event) => {
    const thing = things.find((t) => t.el === event.currentTarget);
    const drag = thing?.drag;
    if (!drag || event.pointerId !== drag.id) return;
    // Held still before letting go: no throw.
    const still = event.timeStamp - drag.last > 90 || event.type === "pointercancel";
    const vx = still ? 0 : thing.vx;
    const vy = still ? 0 : thing.vy;
    drop(thing);
    thing.vx = vx;
    thing.vy = vy;
    thing.vr = Math.max(-360, Math.min(360, vx * SPIN));
  };
  things.forEach((thing) => {
    thing.el.addEventListener("pointerdown", onDown);
    thing.el.addEventListener("pointermove", onMove);
    thing.el.addEventListener("pointerup", onUp);
    thing.el.addEventListener("pointercancel", onUp);
    thing.el.addEventListener("lostpointercapture", onUp);
  });

  // Every frame: follow the scroll, move what was thrown.
  const tick = (time, deltaMs) => {
    const dt = Math.min(deltaMs / 1000, 0.05);
    if (Math.abs(target - now) > 0.0002) {
      now += (target - now) * (1 - Math.exp(-FOLLOW * dt));
      dirty = true;
    } else if (now !== target) {
      now = target;
      dirty = true;
    }
    const slow = Math.exp(-FRICTION * dt);
    things.forEach((thing) => {
      const lift = thing.drag ? LIFT : 1;
      if (Math.abs(thing.lift - lift) > 0.0005) {
        thing.lift += (lift - thing.lift) * Math.min(1, dt * 14);
        dirty = true;
      } else thing.lift = lift;
      if (thing.drag) {
        // The tilt calms when the pointer stops.
        if (performance.now() - thing.drag.last > 80) thing.tiltTo = 0;
        if (Math.abs(thing.tiltTo - thing.tilt) > 0.01) {
          thing.tilt += (thing.tiltTo - thing.tilt) * Math.min(1, dt * 10);
          dirty = true;
        }
        return;
      }
      if (Math.abs(thing.vx) + Math.abs(thing.vy) > 4) {
        thing.ox += thing.vx * dt;
        thing.oy += thing.vy * dt;
        thing.vx *= slow;
        thing.vy *= slow;
        const hit = keepInside(thing);
        if (hit.x && Math.sign(thing.vx) === -hit.x) {
          thing.vx *= -BOUNCE;
          thing.vr *= -BOUNCE;
        }
        if (hit.y && Math.sign(thing.vy) === -hit.y) thing.vy *= -BOUNCE;
        dirty = true;
      } else thing.vx = thing.vy = 0;
      if (Math.abs(thing.vr) > 1) {
        thing.or += thing.vr * dt;
        thing.vr *= slow;
        dirty = true;
      } else thing.vr = 0;
    });
    if (dirty) {
      dirty = false;
      render();
    }
  };

  const briefAccent = brief?.querySelector(".brief__accent");
  const briefInk = briefAccent && createTextInk(briefAccent);

  let pin;
  const ctx = gsap.context(() => {
    // Held in the middle of the screen a while once in full, so it can
    // be read and the brief dropped before Motto comes up over it (user,
    // 7 Dec 2026: it went by too soon). Taller than the screen, it is
    // held with its bottom at the screen's. Made before Motto's pin, so
    // it is measured first (the room it adds moves Motto down).
    if (wrapper && brief) {
      ScrollTrigger.create({
        trigger: brief,
        start: () => (brief.offsetHeight > window.innerHeight ? "bottom bottom" : "center center"),
        end: () => `+=${Math.round(window.innerHeight * BRIEF_HOLD)}`,
        pin: true,
        invalidateOnRefresh: true,
      });
      // "Drop it in." inks from grey to white, letter by letter, as Brief
      // is held; grey again if scrolled back up above it (user, 8 Dec 2026;
      // was a brand gradient): src/js/text-ink.js.
      if (briefInk)
        ScrollTrigger.create({
          trigger: brief,
          start: () => (brief.offsetHeight > window.innerHeight ? "bottom bottom" : "center center"),
          invalidateOnRefresh: true,
          onEnter: briefInk.reveal,
          onLeaveBack: briefInk.hide,
          // Opened or reloaded further down: inked at once.
          onRefresh: (self) => briefInk.place(self.progress > 0),
        });
    }
    pin = ScrollTrigger.create({
      id: "motto", // the footer's hand-over (src/js/page-theme.js)
      trigger: section,
      start: "top top",
      end: () => `+=${window.innerHeight * LENGTH}`,
      pin: true,
      // Pinned exactly at 0 (a fractional page position left a light seam
      // above it on some GPUs).
      onToggle: (self) => {
        if (self.isActive) section.style.top = "0px";
      },
      onRefresh: (self) => {
        if (self.isActive) section.style.top = "0px";
        measure();
        target = now = self.progress * LENGTH;
        dirty = true;
      },
      onUpdate: (self) => {
        target = self.progress * LENGTH;
      },
    });

    // Entry: the wrapper turns from Brief's dark to the desk's light with
    // the scroll, as Motto comes in (user): Brief fades out first, the
    // background turns, then the desk and its things come in. From
    // Milestone to Brief the wrapper turned dark the same way.
    if (wrapper) {
      wrapper.classList.add("is-toned");
      const tokens = getComputedStyle(document.documentElement);
      const ink = tokens.getPropertyValue("--color-ink").trim();
      const white = tokens.getPropertyValue("--color-white").trim();
      const light = "#eeeeee"; // the desk's grain on average
      // The wrapper's colour from two amounts, each moved by one timeline
      // only: towards the dark (Brief) and then towards the light (Motto).
      // Tweened on the wrapper by both, the one that wrote last won when the
      // page jumped across both (a reload or a link further down): the dark
      // over Motto, white behind Brief.
      const tone = { dark: 0, light: 0 };
      const toDark = gsap.utils.interpolate(white, ink);
      const paint = () => {
        wrapper.style.backgroundColor = gsap.utils.interpolate(toDark(tone.dark), light, tone.light);
      };
      // Painted again after each refresh (onRefresh below): a refresh (a
      // resize, or the window coming back from the email app Brief opens)
      // takes the timelines back to their start and on to where they were
      // without their callbacks, so the wrapper was left white behind
      // Brief (user, 24 Dec 2026).
      paint();
      if (brief) {
        // Brief → Motto: no transition (user, 7 Dec 2026): Brief stays as it
        // is and Motto scrolls up over it like any section, its own desk
        // (the backdrop) and things already there.
        wrapper.classList.add("has-cut");
        const briefContent = brief.querySelector(".brief__inner");
        gsap.set(briefContent, { autoAlpha: 0, y: () => 40 * designPx() });
        gsap
          .timeline({
            defaults: { ease: "sine.inOut" },
            scrollTrigger: { trigger: brief, start: "top 75%", end: "top 15%", scrub: 1, invalidateOnRefresh: true, onRefresh: paint },
          })
          // Overlapping, so no screen is left empty between them (user, 7 Dec
          // 2026: white, then black, then Brief): the dark comes as Milestone
          // goes, and Brief's content as the dark settles.
          .to(milestone, { autoAlpha: 0, y: () => -40 * designPx(), duration: 0.35 }, 0.05)
          .to(tone, { dark: 1, duration: 0.25, onUpdate: paint }, 0.25)
          .to(briefContent, { autoAlpha: 1, y: 0, duration: 0.35, ease: "power2.out" }, 0.4);
      } else {
        gsap.set(stage, { autoAlpha: 0 });
        gsap
          .timeline({
            defaults: { ease: "sine.inOut" },
            scrollTrigger: { trigger: section, start: "top 75%", end: "top 10%", scrub: 1, invalidateOnRefresh: true, onRefresh: paint },
          })
          .to(milestone, { autoAlpha: 0, y: () => -40 * designPx(), duration: 0.45 }, 0.05)
          .to(tone, { light: 1, duration: 0.35, onUpdate: paint }, 0.4)
          .to(grain, { autoAlpha: 1, duration: 0.35 }, 0.4)
          .to(stage, { autoAlpha: 1, duration: 0.35, ease: "power2.out" }, 0.55);
      }
    }
  }, section);

  measure();
  document.fonts?.ready.then(() => {
    measure();
    render();
  });
  const resize = new ResizeObserver(() => measure());
  resize.observe(section);
  target = now = pin.progress * LENGTH;
  render();
  gsap.ticker.add(tick);

  return () => {
    gsap.ticker.remove(tick);
    resize.disconnect();
    things.forEach((thing) => {
      thing.el.removeEventListener("pointerdown", onDown);
      thing.el.removeEventListener("pointermove", onMove);
      thing.el.removeEventListener("pointerup", onUp);
      thing.el.removeEventListener("pointercancel", onUp);
      thing.el.removeEventListener("lostpointercapture", onUp);
      thing.el.removeAttribute("style");
      thing.el.classList.remove("is-held");
    });
    scenes.forEach((scene) => {
      scene.el.removeAttribute("style");
      scene.el.classList.remove("is-loose");
      scene.text.removeAttribute("style");
      scene.accents.forEach((accent) => accent.revert());
      scene.cta?.removeAttribute("style");
    });
    hint?.classList.remove("is-tidy");
    ctx.revert();
    briefInk?.revert();
    section.classList.remove("is-enhanced");
    wrapper?.classList.remove("is-toned", "has-cut");
    wrapper?.style.removeProperty("background-color");
    const briefContent = brief?.querySelector(".brief__inner");
    if (briefContent) gsap.set(briefContent, { clearProps: "opacity,visibility,transform" });
  };
}
