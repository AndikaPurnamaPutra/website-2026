// The Work page's three kinds of project (plan 42): the value in Sanity,
// the section's id (the tabs link to it) and the "See all" / search type
// (/work?type=…). isNew: its tab shows a "New" badge in place of its count
// (Figma 2545:5004, 10 Dec 2026).
export const KINDS = [
  { kind: "caseStudy", id: "case-study" },
  // Figma 2545:5004 (9 Dec 2026): Design Showcase before Live Sites.
  { kind: "showcase", id: "design-showcase", isNew: true },
  { kind: "live", id: "live-sites" },
];
