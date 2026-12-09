import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(SplitText);

// Statement (user: after the hero it felt empty and plain; reference
// revelatio.studio, whose list of cities is held while its words light up):
// - the eyebrow rises into view as the hero text does (src/js/hero-intro.js),
//   as it comes up the screen;
// - once the text is centred, the section is held there for LENGTH screens
//   of scrolling, and ink flows through it letter by letter with the scroll,
//   as on drone.riotters.com (user: word by word it was rough; measured on
//   the site): each letter turns from the grey to a lighter grey and on to
//   black, over a soft edge of SOFT letters (_statement.scss);
// - the pictures in the text (Figma Story 2425:132, 4 Dec 2026) come in as
//   the ink reaches the letter before each, each on its own clock: a gap
//   opens in the text for each, then it comes in (createGap);
// - the clocks card and the "Schedule a call" button rise as they come up
//   the screen, before the hold (once); the paper plane flies along the
//   dotted arc from us to you, over and over, while the card is in view.
// All of it goes back when scrolled back up, but the eyebrow's rise, which
// plays once (as About and Contact; user). Without JS or with reduced
// motion the text stays black, and the pictures, card and button as in
// Figma.
const RISE = 200; // % of its height the eyebrow and the button rise from
// % of its height their window reaches below them, so descenders (g, p, y)
// are not cut (user report).
const DESCENT = 25;
const LENGTH = 1.8; // screens of scrolling the section is held for (1.2: the ink ran too fast; user)
const WORDS = 0.8; // share of the hold over which the ink flows through
// The ink's soft edge, in letters, and its colours as shares of the text
// colour: the grey, a lighter grey halfway, then the text colour (as
// drone.riotters.com: #c7cccb → #eaeced → #24363f).
const SOFT = 12; // 8 as drone.riotters.com ran too fast at this size (user)
const GREY = 0.2;
const LIGHT = 0.08;

export function initStatementInk() {
  const text = document.querySelector(".statement__text");
  if (!text || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const statement = text.closest(".statement");

  // The text pieces in reading order: the text parts of lines that also hold
  // the icon or the folder, or the whole text of a line, put in a span first
  // (a line is a flex box: its words split straight into it lost the spaces
  // between them); split into words (kept whole on a line) and letters.
  const wrapped = [];
  const pieces = [...text.querySelectorAll(".statement__line")].flatMap((line) => {
    const parts = [...line.querySelectorAll(":scope > span:not(.statement__media)")];
    if (parts.length) return parts;
    const inner = document.createElement("span");
    inner.append(...line.childNodes);
    line.append(inner);
    wrapped.push(inner);
    return [inner];
  });
  // Screen readers get the sentence whole, from a hidden copy; the split
  // pieces are hidden from them (SplitText's own labels sat on plain spans,
  // which screen readers may ignore: Lighthouse, AGENTS.md §15).
  const reading = document.createElement("span");
  reading.className = "visually-hidden";
  reading.textContent = pieces.map((piece) => piece.textContent.trim()).join(" ");
  text.prepend(reading);
  const splits = pieces.map((piece) =>
    SplitText.create(piece, { type: "words, chars", wordsClass: "statement__word", charsClass: "statement__char", aria: "hidden" }),
  );
  const chars = splits.flatMap((split) => split.chars);
  text.classList.add("is-lighting");

  // A letter's ink: 0 grey, 0.5 the lighter grey, 1 the text colour; letter
  // i starts at i / (count + SOFT) of the flow and takes SOFT letters' worth
  // of it, so the last one is through at its end.
  const span = chars.length + SOFT;
  const inkOf = (flow, i) => gsap.utils.clamp(0, 1, (flow * span - i) / SOFT);
  const shade = (ink) => (ink < 0.5 ? GREY + (LIGHT - GREY) * ink * 2 : LIGHT + (1 - LIGHT) * (ink - 0.5) * 2);
  const shown = chars.map(() => -1);

  // Rising into a window of their own: a clip whose bottom edge comes up as
  // much as the element does, so it stays at the element's own place and no
  // wrapper is needed. 1s, power3.out, as the hero text.
  const riseOf = (el, vars) =>
    el &&
    gsap.fromTo(
      el,
      { yPercent: RISE, clipPath: `inset(-20% -20% ${RISE - DESCENT}% -20%)` },
      { yPercent: 0, clipPath: `inset(-20% -20% ${-DESCENT}% -20%)`, duration: 1, ease: "power3.out", paused: true, ...vars },
    );
  const eyebrow = statement.querySelector(".statement__eyebrow");
  const eyebrowRise = riseOf(eyebrow);
  const eyebrowTrigger =
    eyebrowRise &&
    ScrollTrigger.create({
      trigger: eyebrow,
      start: "top 85%",
      // Once (as About and Contact; user): it stays when scrolled back up.
      once: true,
      onEnter: () => eyebrowRise.play(),
      // Opened or reloaded further down: in place at once.
      onRefresh: (self) => self.progress > 0 && eyebrowRise.progress(1),
    });
  // The clocks card and the button, as the card comes up the screen, before
  // the hold, and they stay (once): waiting for the ink to reach the last
  // word left the lower half of the screen empty for most of the hold (user,
  // 4 Dec 2026). The card rises and fades in whole (its parts coming in one
  // by one looked busy; user), the button right after it.
  const card = statement.querySelector(".statement__clocks");
  // The button with its "Free 15-minute call" line under it.
  const button = statement.querySelector(".statement__cta-group");
  const buttonRise =
    card &&
    button &&
    gsap
      .timeline({ paused: true, onComplete: () => gsap.set(card, { clearProps: "transform" }) })
      .fromTo(card, { y: 80, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2, ease: "power3.out" }, 0)
      .add(riseOf(button, { paused: false }), 0.25);
  const cardTrigger =
    buttonRise &&
    ScrollTrigger.create({
      trigger: card,
      // Well on the screen, so it is seen as it plays.
      start: "top 80%",
      once: true,
      onEnter: () => {
        buttonRise.play();
        cardIn(card, "play");
      },
      onRefresh: (self) => {
        if (self.progress <= 0) return;
        buttonRise.progress(1);
        cardIn(card, "instant");
      },
    });
  const flight = card && createFlight(card);

  // The avatars and the photos, each cued by the last letter before it.
  const cued = [
    [text.querySelector(".statement__avatars"), createAvatars],
    [text.querySelector(".statement__photos"), createPhotos],
  ].flatMap(([el, create]) => {
    const piece = el && create(el);
    if (!piece) return [];
    const before = splits[pieces.indexOf(el.previousElementSibling)];
    return [{ piece, after: before ? chars.indexOf(before.chars.at(-1)) : -1, on: false }];
  });
  // Where the hold is: the ink and the pictures cued.
  // `instant` places them at once (a refresh, or a reload further down).
  const place = (progress, instant) => {
    const flow = Math.min(1, progress / WORDS);
    chars.forEach((char, i) => {
      const ink = inkOf(flow, i);
      if (ink === shown[i]) return;
      shown[i] = ink;
      char.style.setProperty("--ink", shade(ink).toFixed(3));
    });
    cued.forEach((item) => {
      // As the ink is through the letter before it.
      const on = item.after < 0 ? flow > 0 : inkOf(flow, item.after) >= 1;
      if (instant) item.piece.progress(on ? 1 : 0);
      else if (on !== item.on) on ? item.piece.play() : item.piece.reverse();
      item.on = on;
    });
  };

  // Held from the section's content (text, card, button) centred on the
  // screen.
  const hold = ScrollTrigger.create({
    trigger: statement.querySelector(".statement__inner"),
    start: "center center",
    end: () => `+=${LENGTH * window.innerHeight}`,
    pin: statement,
    onUpdate: (self) => place(self.progress, false),
    onRefresh: (self) => place(self.progress, true),
  });

  return () => {
    hold.kill();
    eyebrowTrigger?.kill();
    cardTrigger?.kill();
    [eyebrowRise, buttonRise].forEach((rise) => rise?.kill());
    flight?.revert();
    gsap.set([eyebrow, button, card].filter(Boolean), { clearProps: "transform,clipPath,opacity,visibility" });
    cued.forEach(({ piece }) => piece.revert());
    text.classList.remove("is-lighting");
    splits.forEach((split) => split.revert());
    reading.remove();
    wrapped.forEach((inner) => inner.replaceWith(...inner.childNodes));
  };
}

// The paper plane flying from us to you (user, 4 Dec 2026): along the
// dotted arc, left to right, from where it comes out from behind our card
// to where it reaches yours, turned along the arc, fading in as it leaves
// and out as it arrives; then a pause and again. Only while the card is on
// the screen (an IntersectionObserver, which sees the card where it really
// is: a ScrollTrigger here, set up before the section's pin, missed the
// pin's length and stopped the plane halfway through the hold; user), and
// not where the arc is not shown (phones). Without JS or with reduced
// motion it rests where Figma has it.
//
// The arc (arc.svg, 410 × 83, placed at 128, 104 on the 666-wide card) is
// the top of an ellipse: centre (204.75, 82.25), radii 204.5 × 82. The
// plane's box (28.14, its icon turned 39.22°) is centred at (275.07,
// 107.07) on the card; the icon points up-right (-45°), so it is turned 45°
// past the arc's direction.
const ARC = { left: 128, top: 104, cx: 204.75, cy: 82.25, rx: 204.5, ry: 82 };
const PLANE = { x: 275.07, y: 107.07 };
// Angles (rad) along the ellipse from the left: out from behind our card
// (its edge at 0.75) to just short of yours (2.39); seconds.
const FLIGHT = { from: 0.72, to: 2.4, duration: 3.2, fade: 0.45, pause: 0.8 };

// The card coming in (user, 9 Dec 2026): the dotted path draws itself from
// us to you, the "Standby" pill comes as it is done, and then the plane
// flies. Quick (user: slow and odd at first, the path drawn behind the
// plane's own slow flight and the card lifting). "play" as it rises,
// "instant" when the page is opened further down. Kept on the card as well,
// for a script set up after it was sent.
function cardIn(card, how) {
  if (card.dataset.clocksIn) return;
  card.dataset.clocksIn = how;
  card.dispatchEvent(new CustomEvent("clocks:in", { detail: how }));
}

const DRAW = { at: 0.35, duration: 0.9 }; // s from the card's rise
const PILL = 0.45; // s the pill takes
const PILL_ALONE = 0.5; // s from the rise, without a path (phones)

function createFlight(card) {
  const plane = card.querySelector(".statement__plane");
  const arc = card.querySelector(".statement__arc");
  if (!plane || !arc) return null;
  const pill = card.querySelector(".statement__standby-pill");
  const drawsArc = () => Boolean(arc.offsetParent);

  let ready = false;
  let inView = false;
  const path = { share: 0 };
  const showArc = () => {
    arc.style.clipPath = path.share >= 1 ? "" : `inset(-10% ${((1 - path.share) * 100).toFixed(2)}% -10% -10%)`;
  };

  const state = { t: FLIGHT.from };
  const place = () => {
    if (!plane.offsetParent) return;
    const scale = card.offsetWidth / 666;
    const x = ARC.left + ARC.cx - ARC.rx * Math.cos(state.t);
    const y = ARC.top + ARC.cy - ARC.ry * Math.sin(state.t);
    const angle = (Math.atan2(-ARC.ry * Math.cos(state.t), ARC.rx * Math.sin(state.t)) * 180) / Math.PI;
    gsap.set(plane, { x: (x - PLANE.x) * scale, y: (y - PLANE.y) * scale, rotation: angle + 45 });
  };
  const loop = gsap
    .timeline({ paused: true, repeat: -1, repeatDelay: FLIGHT.pause, onRepeat: place })
    .fromTo(state, { t: FLIGHT.from }, { t: FLIGHT.to, duration: FLIGHT.duration, ease: "power1.inOut", onUpdate: place, immediateRender: false }, 0)
    .fromTo(plane, { autoAlpha: 0 }, { autoAlpha: 1, duration: FLIGHT.fade, ease: "none", immediateRender: false }, 0)
    .to(plane, { autoAlpha: 0, duration: FLIGHT.fade, ease: "none" }, FLIGHT.duration - FLIGHT.fade);
  const run = () => (ready && inView && drawsArc() ? loop.play() : loop.pause());

  // Until the card comes in: the plane hidden at its start, the path not
  // drawn, the pill away.
  gsap.set(plane, { autoAlpha: 0 });
  if (pill) gsap.set(pill, { autoAlpha: 0 });
  showArc();
  place();

  let intro;
  const start = (how) => {
    const done = () => {
      ready = true;
      run();
    };
    if (how === "instant") {
      path.share = 1;
      showArc();
      gsap.set(pill, { autoAlpha: 1 });
      return done();
    }
    // Phones (no path, no plane): the pill after the clocks.
    const drawing = drawsArc() ? DRAW.duration : 0;
    intro = gsap
      .timeline({ delay: drawing ? DRAW.at : PILL_ALONE, onComplete: done })
      .to(path, { share: 1, duration: drawing, ease: "power2.inOut", onUpdate: showArc })
      .fromTo(pill, { autoAlpha: 0, y: 6, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: PILL, ease: "back.out(1.6)", clearProps: "transform" }, drawing - 0.15);
  };
  const onIn = (event) => start(event.detail);
  if (card.dataset.clocksIn) start(card.dataset.clocksIn);
  else card.addEventListener("clocks:in", onIn, { once: true });

  // Plays while any of the card is on the screen and the arc is shown.
  const watch = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    run();
  });
  watch.observe(card);

  return {
    revert: () => {
      watch.disconnect();
      intro?.kill();
      loop.kill();
      card.removeEventListener("clocks:in", onIn);
      delete card.dataset.clocksIn;
      arc.style.clipPath = "";
      gsap.set([plane, pill].filter(Boolean), { clearProps: "transform,opacity,visibility" });
    },
  };
}

// The pictures in the text open a gap for themselves (user's pick, 4 Dec
// 2026; popping and dropping in did not suit): the words close up where a
// picture goes, and as the ink reaches it the gap widens, pushing the words
// apart (the lines are centred), then the picture comes in from within it;
// back the other way when scrolled back up. Measured each time it opens, so
// it fits the layout of the moment (the lines on laptops, the paragraph on
// tablets and phones); in the end the styles are the stylesheet's again.
const OPEN = 0.85; // s the gap takes to open
const SHUT = 0.5; // s it takes to close
const EASE = "power4.inOut"; // slow to start and to settle, as a breath
const IN_AT = 0.4; // share of the opening after which the picture comes in

function createGap(group, contents) {
  const parent = group.parentElement;
  // Closed: no width, and the words either side one word space apart (in
  // the laptop's line, a flex box, its gap taken back down to one). Only in
  // the laptop's fixed lines: in the paragraph of tablets and phones the
  // gap opening moved words from line to line and the paragraph grew a
  // line, pushing the card and the button down (user, 9 Dec 2026); there
  // the picture's room is kept from the start and only the picture comes
  // in (null: no gap).
  const closed = () => {
    const style = getComputedStyle(parent);
    if (!style.display.includes("flex")) return null;
    const space = 0.25 * parseFloat(style.fontSize);
    return { width: 0, marginLeft: 0, marginRight: space - parseFloat(style.columnGap || 0) * 2 };
  };
  const unset = () => gsap.set(group, { clearProps: "width,marginLeft,marginRight" });
  // Open: as the stylesheet has it, read with the gap's own styles off.
  const open = () => {
    const now = { width: group.style.width, marginLeft: group.style.marginLeft, marginRight: group.style.marginRight };
    group.style.width = group.style.marginLeft = group.style.marginRight = "";
    const style = getComputedStyle(group);
    const sizes = { width: group.offsetWidth, marginLeft: style.marginLeft, marginRight: style.marginRight };
    Object.assign(group.style, now);
    return sizes;
  };
  let move;
  const stop = () => {
    move?.kill();
    gsap.killTweensOf(contents.targets);
  };
  return {
    play: () => {
      stop();
      if (!closed()) {
        unset();
        move = gsap.timeline().add(contents.show(), 0);
        return;
      }
      move = gsap
        .timeline()
        .to(group, { ...open(), duration: OPEN, ease: EASE, onComplete: unset })
        .add(contents.show(), OPEN * IN_AT);
    },
    reverse: () => {
      stop();
      const shut = closed();
      move = gsap.timeline().add(contents.hide(), 0);
      if (shut) move.to(group, { ...shut, duration: SHUT, ease: EASE }, 0.12);
    },
    // At once: open (1) or closed (0).
    progress: (value) => {
      stop();
      const shut = !value && closed();
      if (shut) gsap.set(group, shut);
      else unset();
      if (value) contents.shown();
      else contents.hidden();
    },
    revert: () => {
      stop();
      unset();
      gsap.set(contents.targets, { clearProps: "all" });
    },
  };
}

// Out of focus to sharp as they come in, as the page transitions blur, on
// top of any filter of their own (the back photo's darkening, which would
// otherwise be lost while it comes in and snap back after); the inline
// filter is taken off once sharp, so it costs nothing while they sit there.
function focus(targets) {
  const own = targets.map((el) => {
    const filter = getComputedStyle(el).filter;
    return filter === "none" ? "" : ` ${filter}`;
  });
  return {
    blur: (i) => `blur(6px)${own[i]}`,
    sharp: (i) => `blur(0px)${own[i]}`,
    done: () => gsap.set(targets, { clearProps: "filter" }),
  };
  // (Hiding starts from the sharp filter written out in full: from the
  // stylesheet's alone, "brightness(0.8)", GSAP would match its numbers to
  // the blur's and pass the photo through black.)
}

// The avatars: one after another, sliding in from the left over the one
// before (the way they overlap), growing and coming into focus, with a
// touch of overshoot as they land.
function createAvatars(group) {
  const avatars = [...group.querySelectorAll("img")];
  const lens = focus(avatars);
  const out = { autoAlpha: 0, xPercent: -40, scale: 0.6, filter: lens.blur };
  return createGap(group, {
    targets: avatars,
    show: () =>
      gsap.fromTo(avatars, out, {
        autoAlpha: 1,
        xPercent: 0,
        scale: 1,
        filter: lens.sharp,
        duration: 0.65,
        ease: "back.out(1.6)",
        stagger: 0.08,
        onComplete: lens.done,
      }),
    hide: () =>
      gsap.fromTo(
        avatars,
        { filter: lens.sharp },
        { autoAlpha: 0, scale: 0.7, filter: lens.blur, duration: 0.25, ease: "power2.in", stagger: { each: 0.04, from: "end" }, immediateRender: false },
      ),
    shown: () => gsap.set(avatars, { autoAlpha: 1, xPercent: 0, scale: 1, clearProps: "filter" }),
    hidden: () => gsap.set(avatars, out),
  });
}

// The photos: they rise from below the line together, straight and out of
// focus, and turn to their places as they come sharp (back -4°, front
// 6.05°, on their boxes; the pictures inside turn from 4° and -6.05°, so
// they start straight, to 0).
function createPhotos(group) {
  const photos = [...group.querySelectorAll(".statement__photo img")];
  const turns = [4, -6.05];
  const lens = focus(photos);
  const out = { autoAlpha: 0, yPercent: 35, scale: 0.85, rotation: (i) => turns[i], filter: lens.blur };
  return createGap(group, {
    targets: photos,
    show: () =>
      gsap.fromTo(photos, out, {
        autoAlpha: 1,
        yPercent: 0,
        scale: 1,
        rotation: 0,
        filter: lens.sharp,
        duration: 0.8,
        ease: "power3.out",
        stagger: 0.05,
        onComplete: lens.done,
      }),
    hide: () =>
      gsap.fromTo(
        photos,
        { filter: lens.sharp },
        { autoAlpha: 0, yPercent: 20, scale: 0.9, filter: lens.blur, duration: 0.25, ease: "power2.in", immediateRender: false },
      ),
    shown: () => gsap.set(photos, { autoAlpha: 1, yPercent: 0, scale: 1, rotation: 0, clearProps: "filter" }),
    hidden: () => gsap.set(photos, out),
  });
}
