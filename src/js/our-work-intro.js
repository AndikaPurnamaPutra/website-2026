import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(SplitText);

// Selected Work (Figma 2443:287, 4 Dec 2026). The cards stick one over the
// other in CSS (src/scss/sections/_our-work.scss); this script:
// - gives the CSS where the head ends when it sticks (--bar), so the pile
//   sticks below it;
// - steps back each card as the ones after it come up over it, a little
//   smaller and darker for each (as the scroll stacks on phones,
//   src/js/scroll-stack.js), worked out from where the cards are on every
//   scroll: a stuck card's own place stands still, so a ScrollTrigger on it
//   would be measured wrong;
// - sets the count in the head (01/05) to the card on top;
// - brings in the head as Our Work's did: text rising into view, once.
// Not with reduced motion: no stepping back or rise (the cards still stack).
const STEP_BACK = 0.04; // scale lost for each card come over
const SHADE = 0.25; // darkest a covered card gets
const RISE = 200; // % of its height text rises from
const DESCENT = 25; // % of its height its window reaches below it

export function initOurWorkIntro() {
  const section = document.querySelector("[data-our-work]");
  if (!section) return () => {};
  const stage = section.querySelector(".our-work__stage");
  const head = section.querySelector(".our-work__header");
  const cards = [...section.querySelectorAll(".our-work__card")];
  const count = section.querySelector("[data-our-work-count]");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // The head's bottom when it sticks (0 where it does not: tablets, phones,
  // short screens).
  const setBar = () => {
    const style = getComputedStyle(head);
    const bar = style.position === "sticky" ? parseFloat(style.top) + head.offsetHeight : 0;
    stage.style.setProperty("--bar", `${bar}px`);
  };
  setBar();
  const resize = new ResizeObserver(setBar);
  resize.observe(head);

  // How far each card has come up to its sticking place: 0 below the
  // screen, 1 stuck.
  let shown = -1;
  let frame = 0;
  const update = () => {
    frame = 0;
    const screen = window.innerHeight;
    const arrived = cards.map((card) => {
      if (getComputedStyle(card).position !== "sticky") return 0;
      const stick = parseFloat(getComputedStyle(card).top) || 0;
      const top = card.getBoundingClientRect().top;
      return gsap.utils.clamp(0, 1, (screen - top) / Math.max(1, screen - stick));
    });
    let onTop = 0;
    cards.forEach((card, i) => {
      if (arrived[i] >= 0.5) onTop = i;
      const over = arrived.slice(i + 1).reduce((sum, value) => sum + value, 0);
      // Its picture and words fade out over the second half of the next
      // card's rise, gone once it is covered: only its plain edge shows in
      // the pile. Stepped back, its padding shrinks below the step, so the
      // picture's top would otherwise peek out over the next card (the
      // first card most, 4 steps back).
      card.style.setProperty("--covered", gsap.utils.clamp(0, 1, (arrived[i + 1] ?? 0) * 2 - 1));
      if (reduced) return;
      card.style.transform = over > 0 ? `scale(${1 - STEP_BACK * over})` : "";
      card.style.setProperty("--shade", over > 0 ? Math.min(1, over) * SHADE : 0);
    });
    if (onTop !== shown && count) {
      shown = onTop;
      count.textContent = String(onTop + 1).padStart(2, "0");
    }
  };
  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  // Where the head sticks changes with the layout (breakpoints).
  window.addEventListener("resize", setBar);
  update();

  // The head rising into view, once (as Our Work's head did).
  let intro;
  let split;
  if (!reduced) {
    const title = section.querySelector(".our-work__title");
    split = title && SplitText.create(title, { type: "lines", linesClass: "our-work__line" });
    const rise = (els, vars) =>
      gsap.fromTo(
        els,
        { yPercent: RISE, clipPath: `inset(-20% -20% ${RISE - DESCENT}% -20%)` },
        { yPercent: 0, clipPath: `inset(-20% -20% ${-DESCENT}% -20%)`, duration: 1, ease: "power3.out", ...vars },
      );
    const timeline = gsap
      .timeline({ paused: true })
      .add(rise(section.querySelector(".our-work__eyebrow")), 0)
      .add(rise(split?.lines ?? [], { stagger: 0.12 }), 0.1)
      .add(rise(section.querySelector(".our-work__count")), 0.2);
    intro = {
      timeline,
      trigger: ScrollTrigger.create({
        trigger: section.querySelector(".our-work__header"),
        start: "top 85%",
        once: true,
        onEnter: () => timeline.play(),
        // Opened or reloaded further down: in place at once.
        onRefresh: (self) => self.progress > 0 && timeline.progress(1),
      }),
    };
  }

  return () => {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
    window.removeEventListener("resize", setBar);
    cancelAnimationFrame(frame);
    resize.disconnect();
    stage.style.removeProperty("--bar");
    cards.forEach((card) => {
      card.style.removeProperty("transform");
      card.style.removeProperty("--shade");
      card.style.removeProperty("--covered");
    });
    if (intro) {
      intro.trigger.kill();
      intro.timeline.progress(1).kill();
      gsap.set(section.querySelectorAll(".our-work__eyebrow, .our-work__count, .our-work__line"), { clearProps: "transform,clipPath" });
    }
    split?.revert();
  };
}
