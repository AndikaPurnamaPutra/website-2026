import { ScrollTrigger } from "gsap/ScrollTrigger";

// Statement on short screens (user, 10 Dec 2026): the section is held with
// its content box (.statement__inner, padding and all) centred on the screen
// (src/js/statement-ink.js), so its words, card and button have to fit the
// screen: at 1440 × 600 they were 632 high, the eyebrow off the top and
// "Free 15-minute call" off the bottom. --fit (_statement.scss) shrinks them
// together, just as much as needed, down to MIN_FIT (0.4: a phone turned
// sideways, 740 × 360, needs 0.42; its text stays at 12); a screen they fit
// keeps 1, Figma's sizes.
const MIN_FIT = 0.4;
const STEP = 0.02;
const MARGIN = 24; // kept clear above the eyebrow and below the note

export function initStatementFit() {
  const inner = document.querySelector(".statement__inner");
  const content = inner?.querySelector(".statement__content");
  const cta = inner?.querySelector(".statement__cta-group");
  if (!inner || !content || !cta) return () => {};

  // The content sits off the box's centre by half the difference of its
  // paddings (120 above, 150 below), so the room is less by that.
  const fits = () => {
    const style = getComputedStyle(inner);
    const offset = Math.abs(parseFloat(style.paddingTop) - parseFloat(style.paddingBottom));
    // Laid-out boxes, not drawn ones: the button rises in from below
    // (a transform) until it comes up the screen.
    const height = cta.offsetTop + cta.offsetHeight - content.offsetTop;
    return height <= window.innerHeight - 2 * MARGIN - offset;
  };

  let current = 1;
  const fit = () => {
    inner.style.removeProperty("--fit");
    let value = 1;
    while (!fits() && value > MIN_FIT) {
      value = Math.max(MIN_FIT, value - STEP);
      inner.style.setProperty("--fit", value.toFixed(2));
    }
    // The hold measures the box: measured again when it changed after
    // the page's triggers were set (fonts, a resize).
    if (value !== current) {
      current = value;
      return true;
    }
    return false;
  };

  let frame = 0;
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (fit()) ScrollTrigger.refresh();
    });
  };

  fit();
  document.fonts?.ready.then(schedule);
  window.addEventListener("resize", schedule);

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", schedule);
    inner.style.removeProperty("--fit");
  };
}
