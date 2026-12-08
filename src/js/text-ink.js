import gsap from "gsap";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(SplitText);

// Ink for the accents that were gradients (user, 8 Dec 2026: grey, faint, then
// black; played in time, as the Hero's gradient wave was, not with the
// scroll): the Hero's "Elite digital" (src/js/hero-highlight.js), Brief's
// "Drop it in." and the mottos' accents (src/js/motto-scroll.js) and the
// receipt's total (src/js/milestone-receipt.js). The text is split into
// letters, each a share of the text's own colour (--ink, _text-ink.scss):
// GREY, or the colour at 1.
// - reveal(): from the grey to the colour, letter after letter;
// - hide(): back to the grey, all together (so it can be revealed again);
// - wave(): once revealed, a wave through it, each letter dipping to the grey
//   and back, as the gradient wave did (a little quicker since 8 Dec
//   2026; user).
// Without JS or with reduced motion the text is simply its colour.
export const GREY = 0.2;
const STAGGER = 0.038; // s between letters
const REVEAL = 0.7; // s a letter takes to ink (user: 0.9 too slow, 0.5 too quick)
const DIP = 0.14; // s to the grey in a wave
const HOLD = 0.28; // s held there
const BACK = 0.9; // s back to the colour
const HIDE = 0.3; // s back to the grey, all together

export function createTextInk(element) {
  // Screen readers get the text whole, from a hidden copy; the letters are
  // hidden from them (as the Statement's).
  const reading = document.createElement("span");
  reading.className = "visually-hidden";
  reading.textContent = element.textContent;
  const split = SplitText.create(element, { type: "words, chars", tag: "span", charsClass: "text-ink__char", aria: "hidden" });
  element.prepend(reading);
  element.classList.add("text-ink");
  const chars = split.chars;
  gsap.set(chars, { "--ink": GREY });
  let shown = false;

  return {
    words: split.words,
    get shown() {
      return shown;
    },
    reveal: () => {
      shown = true;
      gsap.to(chars, { "--ink": 1, duration: REVEAL, ease: "sine.out", stagger: STAGGER, overwrite: true });
    },
    hide: () => {
      shown = false;
      gsap.to(chars, { "--ink": GREY, duration: HIDE, ease: "sine.inOut", overwrite: true });
    },
    // At once: inked (true) or grey.
    place: (inked) => {
      shown = inked;
      gsap.killTweensOf(chars);
      gsap.set(chars, { "--ink": inked ? 1 : GREY });
    },
    wave: () => {
      if (!shown) return;
      chars.forEach((char, i) => {
        gsap
          .timeline({ delay: i * STAGGER })
          // "auto": takes the letter over only as it starts, so a reveal
          // still under way finishes the letters the wave has not reached.
          .to(char, { "--ink": GREY, duration: DIP, ease: "sine.out", overwrite: "auto" })
          .to(char, { "--ink": 1, duration: BACK, ease: "sine.inOut" }, DIP + HOLD);
      });
    },
    revert: () => {
      gsap.killTweensOf(chars);
      reading.remove();
      split.revert();
      element.classList.remove("text-ink");
    },
  };
}
