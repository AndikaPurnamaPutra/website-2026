// Homepage → Selected Work (Figma 2443:287, 4 Dec 2026): five projects,
// each a card that stacks over the one before on the scroll. Figma's copy;
// not in the CMS yet (the Studio's Our Work section has no subtitle,
// description or tags). Pictures: src/assets/images/selected (Figma
// exports, 904 × 628 at 2×). Until the case study pages exist each card
// opens the Work page, searched for the project.
export const selectedWork = {
  eyebrow: "( Selected Work )",
  heading: ["Five wonders,", "up close."],
  moreWorkHref: "/work",
  projects: [
    {
      title: "WELLMO",
      subtitle: "HealthTech Website",
      text: "A calm, trustworthy health platform that explains complex results in plain language.",
      tags: ["UI/UX", "Web Design"],
      image: "selected/wellmo",
      alt: "The WELLMO website on a laptop",
    },
    {
      title: "Papersky",
      subtitle: "SaaS dashboard",
      text: "A component library and dashboard that let a small product team ship screens in hours.",
      tags: ["UI/UX", "Design System"],
      image: "selected/papersky",
      alt: "Papersky dashboard cards and charts",
    },
    {
      title: "Sourpuff",
      subtitle: "Sourdough bakery branding",
      text: "Sourpuff turns the bakery we feel guilty about into one we can enjoy every day.",
      tags: ["Branding Identity", "Packaging", "Communication Materials"],
      image: "selected/sourpuff",
      alt: "Sourpuff bread bags held up with loaves",
    },
    {
      title: "Beyond Boundaries",
      subtitle: "3D motion design",
      text: "Playful 3D scenes and motion built to stop the scroll.",
      tags: ["2D/3D", "Motion"],
      image: "selected/beyond-boundaries",
      alt: "A playful 3D scene of a rocket on a platform",
      dark: true,
    },
    {
      title: "Symata",
      subtitle: "Creative studio landing page",
      text: "A bold, editorial landing page for a studio that wanted to look like no one else.",
      tags: ["UI/UX", "Web design"],
      image: "selected/symata",
      alt: "Pages of the Symata landing page",
    },
  ],
};
