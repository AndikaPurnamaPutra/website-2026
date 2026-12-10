// One-time import of Goobly's project page (Figma 2577:8874, 10 Dec 2026;
// docs/implementation/45-project-detail.md) into its Sanity document
// (project-goobly): tags, tools, the header picture and the blocks, the
// texts as in Figma. The pictures are exports from Figma, passed as a
// folder holding header.png, feature.png and landing.png. Safe to run
// again: it sets the same fields (Sanity keeps one copy of an identical
// file).
//
// Needs SANITY_WRITE_TOKEN in .env at the repo root. Run from the repo root:
//   node --env-file=.env studio/scripts/seed-goobly-detail.mjs <folder>
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const PROJECT = "ao8vrenr";
const DATASET = "production";
const API = `https://${PROJECT}.api.sanity.io/v2025-02-19`;
const TOKEN = process.env.SANITY_WRITE_TOKEN;
const FOLDER = process.argv[2];
if (!TOKEN || !FOLDER) {
  console.error("Needs SANITY_WRITE_TOKEN in .env and the pictures' folder as an argument.");
  process.exit(1);
}

const upload = async (file) => {
  const response = await fetch(`${API}/assets/images/${DATASET}?filename=goobly-${file}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "image/png" },
    body: await readFile(join(FOLDER, file)),
  });
  if (!response.ok) throw new Error(`${file}: ${response.status} ${await response.text()}`);
  const { document } = await response.json();
  console.log(`uploaded ${file} → ${document._id}`);
  return { _type: "image", asset: { _type: "reference", _ref: document._id } };
};

let keys = 0;
const key = () => `goobly${++keys}`;
// Portable text: a paragraph, or a bullet whose first words are bold.
const span = (text, marks = []) => ({ _type: "span", _key: key(), text, marks });
const paragraph = (text) => ({ _type: "block", _key: key(), style: "normal", markDefs: [], children: [span(text)] });
const bullet = (bold, text) => ({
  _type: "block",
  _key: key(),
  style: "normal",
  listItem: "bullet",
  level: 1,
  markDefs: [],
  children: [span(bold, ["strong"]), span(text)],
});
const text = (heading, blocks) => ({ _type: "detailText", _key: key(), heading, text: blocks });

const header = await upload("header.png");
const feature = await upload("feature.png");
const landing = await upload("landing.png");

const body = [
  text("Description", [
    paragraph("Goobly is a wealth management and long-term investing platform built for a generation that values clarity over market noise."),
  ]),
  { _type: "detailImage", _key: key(), image: feature, width: "text", alt: "Goobly’s value pillars: invest with intention, designed for people, long-term thinking" },
  text("The Challenge", [
    paragraph(
      "Traditional investment platforms often overwhelm users with dense charts and short-term urgency. For Goobly, the goal was to translate a calm, disciplined investment philosophy into a digital experience that feels human, intentional, and trustworthy.",
    ),
  ]),
  text("The Approach:", [
    bullet("Editorial Clarity: ", "Generous whitespace paired with high-contrast two-tone typography to visually separate core ideas from \"noise.\""),
    bullet("Modern Fintech Palette:", " Clean neutrals and deep charcoal anchored by vibrant lime accents to balance institutional credibility with modern energy."),
    bullet(
      "Modular Storytelling: ",
      "A mix of bento-grid value pillars, human-centric photography, and a structured dark-mode track record section showcasing Goobly’s ongoing mandates.",
    ),
  ]),
  { _type: "detailTablet", _key: key(), image: landing, alt: "Goobly’s landing page on a tablet" },
  text("Full Preview", [
    paragraph("A closer look at the complete landing page experience for Goobly—crafted to bring calm and clarity to long-term investing."),
    paragraph(
      "From the distraction-free hero and editorial two-tone typography to the modular bento grid and dark-mode track record section, every scroll is paced to guide users from philosophy to trust without overwhelming them with market noise.",
    ),
  ]),
  { _type: "detailImage", _key: key(), image: landing, width: "wide", alt: "Goobly’s landing page, top to bottom" },
];

const response = await fetch(`${API}/data/mutate/${DATASET}?returnIds=true`, {
  method: "POST",
  headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
  body: JSON.stringify({
    mutations: [{ patch: { id: "project-goobly", set: { tags: ["Banking", "Landing Page"], tools: ["figma"], headerImage: header, body } } }],
  }),
});
if (!response.ok) throw new Error(`patch: ${response.status} ${await response.text()}`);
console.log("project-goobly: page set", JSON.stringify(await response.json()));
