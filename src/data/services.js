// Services (Figma 1523:3292; src/components/home/Services.astro). image or
// video: a file name under /assets/images/services/. Used when the CMS has
// no content (src/data/cms.js); the CMS import (studio/scripts/
// seed-services.mjs) started from it.
export const servicesEyebrow = "(What we do)";
export const servicesNote = "Visual trends evolve, but solid systems don’t age. We build clean digital products designed to scale with your business for years, not just seasons.";
export const services = [
  { title: "Branding", href: "#", video: "branding", alt: "FURSYS Manta campaign on a wall display", tags: ["Logo", "Brand Identity", "Motion Design", "Packaging"], text: "We delve into your brand's core values, mission, and vision to create a cohesive identity that resonates with your target audience." },
  { title: "Brand Strategy", href: "#", video: "brand-strategy", alt: "Spotify campaign motion design", tags: ["Social Media", "Strategic Design", "Market Research", "Brand Development"], text: "We turn your vision into a focused brand strategy that gives your business clarity, direction, and room to grow." },
  { title: "UI/UX Design", href: "#", image: "ui-ux", alt: "HiHi shopping app on a phone", tags: ["Mobile", "Website", "UX", "Prototyping", "Design System", "Dashboard"], text: "We create intuitive digital experiences that make complex ideas feel simple, useful, and unmistakably yours." },
  { title: "AI/Web Development", href: "#", image: "ai-web", alt: "Rowfest music festival website", tags: ["CMS Development", "AI Integration", "Framer", "Webflow", "Custom Code"], text: "We transform thoughtful designs into fast, intelligent digital products—combining clean code and AI capabilities to perform beautifully across every screen." },
  { title: "Illustration", href: "#", image: "illustration", alt: "Illustrated train station with a rabbit character", tags: ["Custom Illustration", "Iconography", "2D/3D Art", "Mascot", "Brand Asset"], text: "We craft custom illustrations and visual assets that bring personality, emotion, and a memorable identity to your brand." }
];
