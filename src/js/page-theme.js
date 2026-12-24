import { ScrollTrigger } from "gsap/ScrollTrigger";
import { EXIT } from "./services-scroll.js";

// Page theme (docs/implementation/21-page-theme.md; reference from the user:
// revelatio.studio): the page, every section with it (Services is light as
// it comes up), turns dark as soon as Services shows at the bottom of the
// screen, so it is hardly seen light and the Statement is what turns over
// (user), and
// light again as soon as Services moves on from its last, full picture to the
// next section (its exit starts; user), both ways with the scroll. The switch
// eases in CSS as on revelatio.studio (0.35s, ease: body,
// src/scss/base/_reset.scss).
// Two marks rather than one range: a range starting above the Services pin
// would not take that pin's length into its end.
const DARK_AT = "top 85%"; // the Services' top
// Motto overlaps Milestone's bottom, so at 85% Milestone was still being
// read; the page turns dark once Milestone has quite faded out (it fades
// while Motto's top goes from about 71% to 37% of the screen,
// src/js/motto-scroll.js; user): at 40% its last trace turned over too, a
// flicker.
const MOTTO_DARK_AT = "top 37%";
// Motto covers the screen (it comes up over Brief with no transition,
// src/js/motto-scroll.js), so the page turns light once its top is at the top.
const MOTTO_LIGHT_AT = "top top";
const LIGHT_AT = "top 50%"; // Our Work's top, if Services is not pinned

export function initPageTheme() {
  const services = document.querySelector("[data-services]");
  const ourWork = document.querySelector(".our-work");
  const motto = document.querySelector("[data-motto]");
  const toned = motto?.closest(".tone-shift");

  // Dark stretches: each from one mark to another.
  const ranges = [];
  let night;
  const update = () => {
    const dark = ranges.some(({ from, to }) => from.progress > 0 && to.progress === 0);
    document.body.classList.toggle("is-dark", dark);
    // The Motto wrapper stays dark from its switch on (src/scss/sections/_motto.scss).
    if (night) toned.classList.toggle("is-night", night.progress > 0);
  };
  // Read once all the marks have moved, a frame later (user, 24 Dec 2026):
  // read in a mark's own callback, the marks after it still had their old
  // place, and a long jump (a resize at Brief, or the window coming back
  // from the email app it opens, then down to the footer) crossed a mark
  // with no toggle of its own, so the page stayed dark down to the footer.
  let queued = 0;
  const later = () => {
    if (!queued) queued = requestAnimationFrame(() => {
      queued = 0;
      update();
    });
  };
  const mark = (vars) => ScrollTrigger.create({ end: "max", onUpdate: later, onToggle: later, onRefresh: later, ...vars });

  if (services && ourWork) {
    // Looked up on every refresh: the pin comes and goes with the layout
    // (src/js/services-scroll.js, gsap.matchMedia), and the mark follows.
    const lightAt = () => {
      const pin = ScrollTrigger.getById("services");
      return pin ? pin.end - EXIT * window.innerHeight : LIGHT_AT;
    };
    ranges.push({
      from: mark({ trigger: services, start: DARK_AT }),
      to: mark({ trigger: ourWork, start: lightAt }),
    });
  }
  // Milestone → Brief → Motto (user, 7 Dec 2026): Milestone stays on light
  // and fades out, the page turns dark for Brief, and light again for
  // Motto's desk (its wrapper's colour follows the scroll there,
  // src/js/motto-scroll.js), so the footer comes up light.
  if (motto && toned) {
    night = mark({ trigger: toned.querySelector("[data-brief]") ?? motto, start: MOTTO_DARK_AT });
    ranges.push({ from: night, to: mark({ trigger: motto, start: MOTTO_LIGHT_AT }) });
  }
  update();

  return () => {
    cancelAnimationFrame(queued);
    ranges.forEach(({ from, to }) => {
      from.kill();
      to.kill();
    });
    document.body.classList.remove("is-dark");
    toned?.classList.remove("is-night");
  };
}
