// Sprint calculator, "See what it'll cost" in What we do (Figma 2706:1106
// idle, 2713:1796 to 2713:4679 the states; user, 18 Dec 2026).
// src/components/home/SprintCalculator.astro, src/js/sprint-calculator.js.
//
// Where a bar starts (user, 18 Dec 2026: "pakai usulanmu"): a service starts
// `lag` days after the start of each service in `after` that is picked, the
// latest of them; with none of them picked, on day 1. Figma's frames with
// every service picked: Strategy 1-2, Branding 3-7, UI/UX 5-10, AI/Web 8-12,
// Illustration 4-7. The rows on the board follow the list's order.
export const sprintServices = [
  { id: "strategy", title: "Brand Strategy", days: 2, color: "#5ede53", after: {} },
  { id: "branding", title: "Branding", days: 5, color: "#3660ff", after: { strategy: 2 } },
  { id: "uiux", title: "UI/UX Design", days: 6, color: "#deb953", after: { strategy: 2, branding: 2 } },
  { id: "aiweb", title: "AI/Web Development", days: 5, color: "#5366de", after: { strategy: 2, branding: 5, uiux: 3 } },
  { id: "illustration", title: "Illustration", days: 4, color: "#de8153", after: { strategy: 2, branding: 1 } },
];

// Three weeks of five working days on the board; the third dimmed.
export const sprintWeeks = 3;
// "First concept (avg)": the line at the end of this day.
export const sprintConceptDay = 5;
