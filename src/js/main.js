import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { initPreloader } from "./preloader.js";
import { initHeroIntro } from "./hero-intro.js";
import { initHeroClock } from "./hero-clock.js";
import { initHeroHighlight } from "./hero-highlight.js";
import { initHeroShowreel } from "./hero-showreel.js";
import { initStatementInk } from "./statement-ink.js";
import { initStatementClocks } from "./statement-clocks.js";
import { initStatementFit } from "./statement-fit.js";
import { initPageTheme } from "./page-theme.js";
import { initCoin3d } from "./coin-3d.js";
import { initServicesScroll } from "./services-scroll.js";
import { initSprintCalculator } from "./sprint-calculator.js";
import { initInviewVideos } from "./inview-videos.js";
import { initWorkCarousels } from "./work-carousel.js";
import { initOurWorkIntro } from "./our-work-intro.js";
import { initOurWorkFit } from "./our-work-fit.js";
import { initWorkCursor } from "./work-cursor.js";
import { initWorkDrag } from "./work-drag.js";
import { initWorkTabs } from "./work-tabs.js";
import { initWorkSearch } from "./work-search.js";
import { initWorkIntro } from "./work-intro.js";
import { initWorkCollage } from "./work-collage.js";
import { initDetailPage } from "./detail-page.js";
import { initMarquees } from "./marquee.js";
import { initTrustedIntro } from "./trusted-intro.js";
import { initMilestoneReceipt } from "./milestone-receipt.js";
import { initBriefDrop } from "./brief-drop.js";
import { initMottoScroll } from "./motto-scroll.js";
import { initPrinciplesScroll } from "./principles-scroll.js";
import { initAboutGallery } from "./about-gallery.js";
import { initAboutIntro } from "./about-intro.js";
import { initAboutTeam } from "./about-team.js";
import { initHeader } from "./header.js";
import { initWorkMenu } from "./work-menu.js";
import { initMobileMenu } from "./mobile-menu.js";
import { initFooterForm } from "./footer-form.js";
import { initFooterReveal } from "./footer-reveal.js";
import { initSkeleton } from "./skeleton.js";
import { initSmoothScroll, getSmoothScroll } from "./smooth-scroll.js";
import { initBackLink } from "./back-link.js";
import { initContactForm } from "./contact-form.js";
import { initContactIntro } from "./contact-intro.js";
import { initContactOffice } from "./contact-office.js";
import { initScrollMemory, initResizeScrollKeeper } from "./scroll-memory.js";
import { initPageTransitions } from "./page-transition.js";

gsap.registerPlugin(ScrollTrigger);
// Phones: the browser's bars coming and going while scrolling resize the
// window; those resizes do not refresh the scroll animations (they made the
// showreel's growth jump; user report).
ScrollTrigger.config({ ignoreMobileResize: true });

let cleanups = [];

// Set up again for each page shown by a page transition (src/js/page-
// transition.js), and torn down before it leaves. The smooth scroll stays for
// the whole visit; the preloader and the scroll memory are for the first
// page only (`first`).
function initPage(first) {
  // After the smooth scroll, which it holds while it plays.
  if (first) cleanups.push(initPreloader());
  cleanups.push(initHeroIntro());
  cleanups.push(initHeroClock());
  cleanups.push(initHeroHighlight());
  cleanups.push(initHeroShowreel());
  cleanups.push(initCoin3d());
  // Before the ink: its hold measures the section at its fitted size.
  cleanups.push(initStatementFit());
  cleanups.push(initStatementInk());
  cleanups.push(initStatementClocks());
  cleanups.push(initServicesScroll());
  cleanups.push(initSprintCalculator());
  cleanups.push(initWorkCarousels());
  cleanups.push(initOurWorkFit());
  cleanups.push(initOurWorkIntro());
  cleanups.push(initWorkDrag());
  // Before the tabs: it decides which part of the page shows.
  cleanups.push(initWorkSearch());
  // After the search: on a search address the hero is not played.
  cleanups.push(initWorkIntro());
  cleanups.push(initWorkCollage());
  cleanups.push(initWorkTabs());
  cleanups.push(initWorkCursor());
  cleanups.push(initDetailPage());
  cleanups.push(initMarquees());
  cleanups.push(initTrustedIntro());
  cleanups.push(initMilestoneReceipt());
  cleanups.push(initBriefDrop());
  cleanups.push(initMottoScroll());
  cleanups.push(initPrinciplesScroll());
  // After the Principles pin, so its pin spacer is measured.
  cleanups.push(initAboutGallery());
  cleanups.push(initAboutIntro());
  cleanups.push(initAboutTeam());
  // After the pinned sections so their pin spacers exist.
  cleanups.push(initInviewVideos());
  // After the services pin so its pin spacer can be measured.
  cleanups.push(initHeader());
  // After the pins above Our Work (Services), which move it down.
  cleanups.push(initPageTheme());
  cleanups.push(initWorkMenu());
  cleanups.push(initMobileMenu());
  cleanups.push(initFooterForm());
  cleanups.push(initFooterReveal());
  cleanups.push(initSkeleton());
  cleanups.push(initBackLink());
  cleanups.push(initContactForm());
  cleanups.push(initContactIntro());
  cleanups.push(initContactOffice());
  // Last, so every pin spacer exists before the scroll position is restored.
  if (first) cleanups.push(initScrollMemory());
}

function destroyPage() {
  // Clean up page-specific animations here.
  cleanups.forEach((cleanup) => cleanup());
  cleanups = [];
}

initSmoothScroll();
initResizeScrollKeeper(getSmoothScroll);
initPage(true);
initPageTransitions({ setUp: () => initPage(false), tearDown: destroyPage });
