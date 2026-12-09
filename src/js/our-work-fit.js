// Selected Work's cards on short laptop screens (user, 9 Dec 2026): a card
// is as tall as the screen allows (--card-h, src/scss/sections/_our-work.scss),
// so on a short or wide one (1280 × 720, 1536 × 864, 1600 × 900) a card
// whose name runs to two lines ran out of it, "View case study" past its
// bottom. The card keeps its height (the pile stays as it is); its words
// fit it instead: --fit shrinks the name, the subtitle and the room between
// them, just as much as the fullest card needs, all the cards alike (the
// text and the tags keep their size). A card that fits keeps 1, so tall screens show Figma's sizes.
// Only where the cards pile (laptops and up, not short screens); elsewhere a
// card is as tall as its words.
const MIN_FIT = 0.6;
const STEP = 0.03;

export function initOurWorkFit() {
  const infos = [...document.querySelectorAll(".our-work__info")];
  if (!infos.length) return () => {};
  const piled = window.matchMedia("(min-width: 1024px) and (min-height: 500px)");

  // The height its children need, stacked with the gaps between them.
  const needed = (info) => {
    const kids = [...info.children];
    const gap = parseFloat(getComputedStyle(info).rowGap) || 0;
    return kids.reduce((sum, kid) => sum + kid.getBoundingClientRect().height, 0) + gap * (kids.length - 1);
  };

  // One value for all the cards, the one the fullest card needs, so the
  // names in the pile stay one size.
  const set = (value) => infos.forEach((info) => info.style.setProperty("--fit", value.toFixed(2)));
  // Still too short at MIN_FIT (1440 × 600: a card 291 high; user, 9 Dec
  // 2026: keep the pile's scroll): the head no longer sticks over the pile
  // (is-compact, _our-work.scss), so a card takes nearly the whole screen,
  // and the words are fitted again. Only if even that is too short are the
  // cards unpiled (is-unpiled), as under 500 high.
  const stage = infos[0].closest(".our-work__stage");
  const head = stage?.querySelector(".our-work__header");
  // The head's bottom when it sticks, which the cards' height hangs on (as
  // src/js/our-work-intro.js), set again as the layout changes.
  const setBar = () => {
    if (!head) return;
    const style = getComputedStyle(head);
    const bar = style.position === "sticky" ? parseFloat(style.top) + head.offsetHeight : 0;
    stage.style.setProperty("--bar", `${bar}px`);
  };
  const overflows = () => infos.some((info) => needed(info) > info.clientHeight + 0.5);
  const shrink = () => {
    let value = 1;
    set(value);
    while (overflows() && value > MIN_FIT) {
      value = Math.max(MIN_FIT, value - STEP);
      set(value);
    }
    return !overflows();
  };
  const layout = (name) => {
    stage?.classList.remove("is-compact", "is-unpiled");
    if (name) stage?.classList.add(name);
    setBar();
  };
  const fit = () => {
    layout();
    infos.forEach((info) => info.style.removeProperty("--fit"));
    if (!piled.matches) return;
    if (shrink()) return;
    layout("is-compact");
    if (shrink()) return;
    infos.forEach((info) => info.style.removeProperty("--fit"));
    layout("is-unpiled");
  };

  let frame = 0;
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(fit);
  };

  fit();
  document.fonts?.ready.then(schedule);
  window.addEventListener("resize", schedule);
  piled.addEventListener("change", schedule);

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", schedule);
    piled.removeEventListener("change", schedule);
    infos.forEach((info) => info.style.removeProperty("--fit"));
    stage?.classList.remove("is-compact", "is-unpiled");
  };
}
