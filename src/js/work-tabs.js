import { getSmoothScroll } from "./smooth-scroll.js";

// The Work page's bar (plan 42, step 4; src/components/work/WorkTabs.astro):
// the tab of the section under the bar is lit (the first one until a
// section reaches it, as in Figma); a tab scrolls to its section, which then
// starts just under the bar (smoothly with Lenis, at once with reduced
// motion). Phones: the lit tab is kept in view in its sideways row.
// While search results show (src/js/work-search.js), a tab's data-target
// names its results group or first list row instead, and a tab with no
// results (is-empty) does nothing.
export function initWorkTabs() {
  const bar = document.querySelector("[data-work-tabs]");
  if (!bar) return () => {};
  const tabs = [...bar.querySelectorAll(".work-tabs__tab")];
  // Looked up each time: the search changes them.
  const target = (tab) => {
    const element = document.getElementById(tab.dataset.target || tab.hash.slice(1));
    return element && element.offsetParent !== null && !tab.classList.contains("is-empty") ? element : null;
  };
  const nav = bar.querySelector(".work-tabs__nav");
  const events = new AbortController();
  let current = null; // none set yet (the markup lights the first)
  // The tab clicked stays lit while the page scrolls to its section, not
  // the ones it passes (user, 10 Dec 2026: the tab seemed not to change).
  let holding = false;
  let release = 0;

  // One white pill under the tabs, slid to the lit one (_work.scss).
  const pill = document.createElement("span");
  pill.className = "work-tabs__pill";
  pill.setAttribute("aria-hidden", "true");
  nav.prepend(pill);
  nav.classList.add("has-pill");
  // `still`: put there at once (at the start, on a resize).
  const placePill = (still) => {
    const tab = tabs[current];
    pill.classList.toggle("is-off", !tab);
    if (!tab) return;
    pill.classList.toggle("is-moving", !still);
    pill.style.setProperty("--pill-a", `${tab.offsetLeft}px`);
    pill.style.setProperty("--pill-b", `${tab.offsetLeft + tab.offsetWidth}px`);
  };

  const light = (index) => {
    if (index === current) return;
    const first = current === null;
    current = index;
    placePill(first);
    tabs.forEach((tab, i) => {
      tab.classList.toggle("is-active", i === index);
      if (i === index) tab.setAttribute("aria-current", "true");
      else tab.removeAttribute("aria-current");
    });
    // Only the row itself scrolls, not the page.
    const tab = tabs[index];
    if (tab && nav.scrollWidth > nav.clientWidth) {
      nav.scrollTo({ left: tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
    }
  };

  // Where the bar's bottom edge rests once stuck: under the header, or at
  // the top of the screen while the header is slid away (scrolling down;
  // src/js/header.js, the bar follows it: _work.scss).
  const stuckTop = () => parseFloat(getComputedStyle(bar).top);
  const restingBottom = (headerAway) => (headerAway ? -1 : stuckTop()) + bar.offsetHeight;
  // A section counts as reached once it is under the bar wherever the bar
  // is (user, 10 Dec 2026: with the header slid away the bar rose 65 above
  // where the section had been brought to, so the tab clicked stayed unlit
  // and the one before it stayed lit).
  const line = () => Math.max(bar.getBoundingClientRect().bottom, restingBottom(false));
  const update = () => {
    if (holding) return;
    // Stuck under the header: only then does its white reach up behind the
    // header (before, it would hide the end of Selected Work's grey fade).
    bar.classList.toggle("is-stuck", bar.getBoundingClientRect().top <= parseFloat(getComputedStyle(bar).top) + 1);
    const edge = line() + 1;
    let index = tabs.findIndex((tab) => target(tab));
    tabs.forEach((tab, i) => {
      const section = target(tab);
      if (section && section.getBoundingClientRect().top <= edge) index = i;
    });
    light(index); // -1: no section (a search with no result), none lit
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener(
      "click",
      (event) => {
        event.preventDefault();
        const section = target(tab);
        if (!section) return;
        // Where the bar will be once there: scrolling down the header slides
        // away and the bar rises to the top of the screen; up, it comes back.
        const down = section.getBoundingClientRect().top > restingBottom(false);
        const top = section.getBoundingClientRect().top + window.scrollY - restingBottom(down) + 1;
        const lenis = getSmoothScroll();
        light(i);
        history.replaceState(history.state, "", tab.hash);
        const done = () => {
          clearTimeout(release);
          holding = false;
          update();
        };
        if (lenis) {
          holding = true;
          // A wheel or a key stopping the glide does not complete it: let go
          // after its length anyway.
          clearTimeout(release);
          release = setTimeout(done, 1400);
          lenis.scrollTo(top, { duration: 1.2, onComplete: done });
        } else window.scrollTo({ top, behavior: "instant" });
      },
      { signal: events.signal },
    );
  });

  window.addEventListener("scroll", update, { passive: true, signal: events.signal });
  window.addEventListener("resize", update, { passive: true, signal: events.signal });
  // The tabs' widths change with the size and once the font is in.
  const sizes = new ResizeObserver(() => placePill(true));
  tabs.forEach((tab) => sizes.observe(tab));
  update();

  return () => {
    clearTimeout(release);
    events.abort();
    sizes.disconnect();
    pill.remove();
    nav.classList.remove("has-pill");
  };
}
