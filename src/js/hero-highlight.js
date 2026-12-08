import gsap from "gsap";
import { createTextInk } from "./text-ink.js";

// Hero headline accent "Elite digital" (reference from the user: the
// highlight on manual.studio; grey to black since 8 Dec 2026, was a brand
// gradient): grey until the headline is up, then it inks to black letter by
// letter, shortly after load (after the preloader, once the headline has
// risen: "hero:introduced"); a wave runs through it again (each letter
// dipping to the grey and back) when the pointer enters the headline and
// each time it moves onto the other word (src/js/text-ink.js). Without JS or
// with reduced motion it is black, as the rest of the headline.
const LOAD_DELAY = 0.8;

export function initHeroHighlight() {
  const title = document.querySelector(".hero__title");
  const accent = title?.querySelector(".hero__title-accent");
  if (!accent || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};

  const ink = createTextInk(accent);
  const preloading = document.documentElement.classList.contains("is-preloading");
  const onLoad = gsap.delayedCall(LOAD_DELAY, ink.reveal).pause();
  const afterIntro = () => onLoad.restart(true);
  if (preloading) document.addEventListener("hero:introduced", afterIntro, { once: true });
  else onLoad.play();

  // A new wave when the pointer comes onto the headline and again each time
  // it moves onto the other word of the accent (as on manual.studio; user).
  // Entering the headline over a word counts as coming onto the headline.
  let word;
  const onEnter = () => {
    word = undefined;
    ink.wave();
  };
  const onWord = (event) => {
    const now = event.currentTarget;
    if (word !== undefined && now !== word) ink.wave();
    word = now;
  };
  title.addEventListener("mouseenter", onEnter);
  ink.words.forEach((el) => el.addEventListener("mouseenter", onWord));

  return () => {
    onLoad.kill();
    document.removeEventListener("hero:introduced", afterIntro);
    title.removeEventListener("mouseenter", onEnter);
    ink.words.forEach((el) => el.removeEventListener("mouseenter", onWord));
    ink.revert();
  };
}
