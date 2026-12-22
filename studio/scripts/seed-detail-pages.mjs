// One-time import of project pages (docs/implementation/45-project-detail.md):
// tags, tools, the header picture and the blocks, the texts as in Figma.
//   22 Dec 2026: Sustain 2691:978, GlowDént 2789:1183, CreaMate.ai 2779:3367,
//     Ela De Pure 2792:5957.
//   22 Dec 2026, later: Hermo 2792:6839, Staybil 2797:2846, Continental
//     2797:5719, Statement. 2800:9861, Aethere 2800:11652.
//   22 Dec 2026, last: Silence 2800:13836, ECHO 2802:14859 (the Wellness
//     E-commerce project), Elevd.AI 2802:16996, Auralink 2803:31217.
//   22 Dec 2026, fourth: Le Friance 2802:26183, Kindsight 2802:24359, Finora
//     2802:23315, Papersky (the website, a project of its own) 2802:22394, M@KA
//     2802:21952.
//   22 Dec 2026, fifth: SpendIQ 2802:18599, The Lost Youth 2802:18258.
// Projects that exist get their page; the ones with `create` are new Design
// Showcase projects (user, 22 Dec 2026), placed last in the Studio's order,
// their header picture as the card's cover.
//
// The pictures are 2x exports from Figma, passed as a folder holding one
// folder per project (named by its slug) with header.png, image1.png (and
// image2.png), landing.png, for Sustain screen.png (its hero, shown on the
// laptop), and for Silence, Elevd.AI, Finora, Papersky and The Lost Youth laptop.png (the laptop mockup, as
// wide as the window). Safe to run again: it sets the same fields (Sanity keeps one
// copy of an identical file).
//
// Needs SANITY_WRITE_TOKEN in .env at the repo root. Run from the repo root,
// naming the projects to import (all of them when none is named):
//   node --env-file=.env studio/scripts/seed-detail-pages.mjs <folder> [slug …]
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const PROJECT = "ao8vrenr";
const DATASET = "production";
const API = `https://${PROJECT}.api.sanity.io/v2025-02-19`;
const TOKEN = process.env.SANITY_WRITE_TOKEN;
const FOLDER = process.argv[2];
const ONLY = process.argv.slice(3);
if (!TOKEN || !FOLDER) {
  console.error("Needs SANITY_WRITE_TOKEN in .env and the pictures' folder as an argument.");
  process.exit(1);
}

const upload = async (slug, file) => {
  const response = await fetch(`${API}/assets/images/${DATASET}?filename=${slug}-${file}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "image/png" },
    body: await readFile(join(FOLDER, slug, file)),
  });
  if (!response.ok) throw new Error(`${slug}/${file}: ${response.status} ${await response.text()}`);
  const { document } = await response.json();
  console.log(`uploaded ${slug}/${file} → ${document._id}`);
  return { _type: "image", asset: { _type: "reference", _ref: document._id } };
};

let keys = 0;
const key = () => `page${++keys}`;
// Portable text: a paragraph, or a bullet whose first words are bold.
const span = (text, marks = []) => ({ _type: "span", _key: key(), text, marks });
const paragraph = (text) => ({ _type: "block", _key: key(), style: "normal", markDefs: [], children: [span(text)] });
// A paragraph with bold words: ["plain", ["bold"], "plain", …].
const rich = (...parts) => ({
  _type: "block",
  _key: key(),
  style: "normal",
  markDefs: [],
  children: parts.map((part) => (Array.isArray(part) ? span(part[0], ["strong"]) : span(part))),
});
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
const image = (picture, alt, width = "text") => ({ _type: "detailImage", _key: key(), image: picture, width, alt });

const PAGES = [
  {
    slug: "sustain",
    tags: ["Wellness", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        paragraph(
          "Sustain is a modern wellness concept built for brands that offer many treatments under one roof: nutrition, weight management, skin health, hormonal balance, mental wellness, and daily-care products. The goal was a calm, premium digital experience that supports long-term wellbeing and helps people feel guided, not overwhelmed.",
        ),
      ]),
      image(await pic("image1.png"), "Sustain’s treatments, specialists and products as cards"),
      text("The Challenge", [
        paragraph(
          "People looking for wellness care are rarely in a shopping mood. They're tired, uncertain, and often unsure where to begin. Yet most wellness platforms greet them with loud promises, clinical language, and a wall of services competing for attention.",
        ),
        paragraph("We had to resolve three tensions:"),
        bullet("Breadth vs. clarity:", " many services, yet every visitor should quickly find the one that fits them."),
        bullet("Medical vs. human:", " topics like hormones and weight can feel intimidating, so the experience had to earn trust instead of creating anxiety."),
        bullet("Premium vs. approachable:", " a high-end feel without becoming cold or exclusive."),
      ]),
      text("The Approach:", [
        bullet("Clarity first.", " The page unfolds like a conversation, and treatments open one at a time in a numbered list instead of a crowded grid."),
        bullet("Trust before transaction.", " Philosophy, specialists, and real stories come before any price."),
        bullet("Soft, not sterile.", " Warm earthy tones, natural photography, and generous whitespace replace clinical blues."),
        bullet("One system.", " Every treatment shares the same modular structure, so new services fit right in."),
      ]),
      { _type: "detailLaptop", _key: key(), image: await pic("screen.png"), alt: "Sustain’s landing page on a laptop" },
      text("Full Preview", [
        paragraph("A closer look at the complete landing page experience for Sustain, crafted to make wellness care feel calm, guided, and personal."),
        paragraph(
          "From the soft, sunlit hero and the numbered treatment list to the specialists, real stories, and daily formula, every scroll is paced to build trust before anyone is asked to book.",
        ),
      ]),
      image(await pic("landing.png"), "Sustain’s landing page, top to bottom", "wide"),
    ],
  },
  {
    slug: "glowdent",
    create: { rank: "0|1000go", title: "GlowDént - Dentist Appointment Website", keywords: ["dentist", "clinic", "health"] },
    tags: ["Health", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        paragraph(
          "GlowDént is a dental clinic website concept that makes booking a dentist appointment feel calm, simple, and personal. With a clean layout, soft neutral palette, and warm editorial typography, every detail reflects the clinic's core values: trust, care, and confidence.",
        ),
      ]),
      image(await pic("image1.png"), "GlowDént’s website pages side by side"),
      text("The Challenge", [
        rich(
          "For many patients, visiting the dentist starts with anxiety, and most ",
          ["dental clinic websites"],
          " don't help. They often feel cold, clinical, and cluttered, which makes it hard to find the right treatment or book a visit with confidence. The challenge was to design a ",
          ["healthcare website"],
          " that feels as reassuring as a friendly front desk and turns first-time visitors into booked appointments.",
        ),
      ]),
      image(await pic("image2.png"), "GlowDént’s website on a laptop"),
      text("The Approach:", [
        paragraph("We focused on comfort and clarity at every step:"),
        bullet("Human-first visuals: ", "real, smiling portraits replace sterile clinic imagery, so patients connect with people, not equipment."),
        bullet("Editorial typography: ", 'a mix of clean sans-serif and elegant serif italic gives the brand a warm, premium voice ("Caring for Your Smile").'),
        bullet("Calming color palette: ", "soft greys, slate blue, and a warm brown accent reduce visual noise and build a sense of trust."),
        bullet("Trust at first scroll: ", "satisfaction rate, patient count, ratings, and real testimonials sit right after the hero to reassure hesitant visitors."),
        bullet(
          "Clear path to booking: ",
          'services like Orthodontics, Cosmetic Dentistry, and Pediatric Dentistry are easy to scan, with a "Get Appointment" CTA always within reach.',
        ),
      ]),
      text("Full Preview", [
        paragraph(
          "A complete look at the GlowDént experience, from a warm, welcoming hero to clear service details, real patient stories, and a simple path to booking. Every section is designed to make patients feel at ease before they even step into the clinic.",
        ),
      ]),
      image(await pic("landing.png"), "GlowDént’s landing page, top to bottom", "wide"),
    ],
  },
  {
    slug: "creamate",
    create: { rank: "0|1000h4", title: "CreaMate.ai - AI Video Generator Landing Page Website", keywords: ["ai", "video", "creator"] },
    tags: ["AI", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        paragraph(
          "CreaMate.ai is an AI video generator for people who publish in vertical: creators, brands, and agencies living on Reels, TikTok, and Shorts. The landing page is designed in the same format its users post in, so every scroll feels less like reading about a tool and more like watching what it makes.",
        ),
      ]),
      image(await pic("image1.png"), "CreaMate.ai’s hero, “Instant vision”"),
      text("The Challenge", [
        paragraph(
          "AI-generated content has an image problem: it often looks generic, overproduced, or obviously machine-made. For an AI video generator, that doubt is the biggest barrier to signing up. The challenge was to design a landing page with enough taste to answer it, proving that CreaMate's output can feel custom and premium before a visitor ever types a prompt.",
        ),
      ]),
      image(await pic("image2.png"), "A person in a blue knit sweater, glasses lifted"),
      text("The Approach:", [
        bullet("A 9:16 first impression:", " the hero centers on a vertical video card framed by TikTok, Reels, Shorts, and Lemon8, so creators recognize their own world in the first second."),
        bullet("Blue and black as chapters:", " the page switches between electric blue and near-black, with numbered sections (/01, /02, /03) that pace the story like scenes in a short film."),
        bullet("A serif with a point of view:", ' an italic serif carries the creative voice ("Instant", "Crafted", "Beautiful"), while a clean grotesk keeps every detail easy to read.'),
        bullet("Features as a quiet index:", " six capabilities sit in simple rows, one line and one arrow each, so the product feels powerful without feeling complicated."),
        bullet("The work as the proof:", " the closing showcase is a feed of vertical cards, from product shots to podcast clips, all labeled as made with CreaMate."),
      ]),
      text("Full Preview", [
        paragraph('A closer look at the full CreaMate.ai landing page, from the "Instant Vision" hero to the final feed of generated work.'),
        paragraph(
          "Each section trades color and pace like a well-edited reel: blue for who it's for and how it works, black for what it can do, and a scroll-stopping showcase that lets the content close the deal.",
        ),
      ]),
      image(await pic("landing.png"), "CreaMate.ai’s landing page, top to bottom", "wide"),
    ],
  },
  {
    slug: "ela-de-pure",
    create: { rank: "0|1000hk", title: "Ela De Pure - Skincare Landing Page", keywords: ["skincare", "beauty", "shop"] },
    tags: ["Beauty", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        paragraph(
          "Ela De Pure is a skincare brand that treats self-care like a small daily pleasure, not a clinical routine. From face masks to everyday essentials, every product is made to feel as fresh as your favorite treat, and the landing page was designed to taste the same way.",
        ),
      ]),
      image(await pic("image1.png"), "Ela De Pure’s landing page on a laptop"),
      text("The Challenge", [
        paragraph(
          "The skincare aisle is crowded with brands that all look the same: white backgrounds, lab-like product shots, and claims that blur together. Ela De Pure wanted to stand out by feeling human instead of clinical.",
        ),
        paragraph("The challenge was to turn a face mask brand into something people crave, while still building enough trust in what goes on their skin."),
      ]),
      text("The Approach:", [
        bullet("Indulgence over the lab: ", "juicy, close-up moments like a popsicle bite and a slice of watermelon replace clinical imagery, making freshness something you can almost taste."),
        bullet("Big, bold, and lowercase: ", 'an oversized "glow naturally." and a two-tone headline that lights up on scroll give the brand a confident, friendly voice.'),
        bullet("Warm neutrals with a dark stage: ", "clean white sections alternate with deep charcoal cards, while terracotta and caramel tones echo skin, fruit, and natural ingredients."),
        bullet("Products with a personality: ", 'each mask gets a name and a promise, "Tea Tree — Calm & Clear" and "Collagen — Hydrate & Revive", backed by simple benefit tags.'),
        bullet("Social proof that sounds real: ", '20K+ reviews and a cycling list of customer reactions ("Fresh & fruity!", "Totally amazing!") let the community speak in its own words.'),
      ]),
      text("Full Preview", [
        paragraph('A closer look at the full Ela De Pure landing page, from the "glow naturally." hero to the final invitation to bring glow into the real world.'),
        paragraph("The page alternates between bright, airy moments and rich dark cards, guiding visitors from craving to trust: first the feeling, then the products, then the people who love them."),
      ]),
      image(await pic("landing.png"), "Ela De Pure’s landing page, top to bottom", "wide"),
    ],
  },
  {
    slug: "hermo",
    create: { rank: "0|1000i0", title: "Hermo - Villa & Resort Landing Page", keywords: ["villa", "resort", "travel"] },
    tags: ["Hospitality", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        paragraph(
          "Hermo is a villa and resort brand for travelers who seek stillness, comfort, and quiet luxury. Beyond the stay itself, Hermo takes care of the whole journey, from flights and tours to visa assistance, so guests can arrive with nothing left to think about but rest.",
        ),
      ]),
      text("The Challenge", [
        paragraph(
          "Travel booking is often anything but relaxing: endless tabs, flashing deals, and too many decisions before the trip even begins. For a brand built on stillness, that kind of noise works against everything it promises.",
        ),
        paragraph("The challenge was to design a landing page where planning feels as calm as arriving, while still showing the full range of services and the trust behind them."),
      ]),
      image(await pic("image1.png"), "Hermo’s numbers: 100% verified bookings, 25k+ guests, 210 destinations, 80 partners"),
      text("The Approach:", [
        bullet("Room to breathe: ", "generous whitespace, light typography, and soft section breaks let every element rest, so the page feels as unhurried as a slow morning at the villa."),
        bullet("A misty, coastal palette: ", "clean white and pale sky blue meet slate and near-black, echoing sea air, stone, and shade instead of loud travel-site colors."),
        bullet("Calm proof, not hard selling: ", "trust arrives as simple numbers (100% verified bookings, 25k+ guests, 210 destinations) and real guest stories, never as countdown timers or pop-ups."),
        bullet("Stays shown like postcards: ", "featured villas use tall, softly lit photography with just the essentials, location, price, and length of stay, so each destination speaks for itself."),
        bullet("A horizon to end on: ", 'the footer closes with an oversized "Hermo" wordmark fading into pale blue, like the last view of the sea before you leave.'),
      ]),
      text("Full Preview", [
        paragraph("A closer look at the full Hermo landing page, from the sunlit villa hero to the fading horizon of the final wordmark."),
        paragraph(
          "Every section moves at a slower pace than a typical booking site: first the promise, then the care behind it, then the places themselves, so visitors feel the retreat long before they reserve it.",
        ),
      ]),
      image(await pic("landing.png"), "Hermo’s landing page, top to bottom", "wide"),
    ],
  },
  {
    slug: "staybil",
    create: { rank: "0|1000ig", title: "Staybil - Personal Wellness Intelligence Website", keywords: ["wellness", "ai", "health"] },
    tags: ["Wellness", "AI", "Website", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        paragraph(
          "Staybil is a personal wellness intelligence platform that learns from your habits, physical condition, and lifestyle. Instead of tracking nutrition, movement, mindset, and rest in separate apps, its AI connects the dots between them, creating a wellness plan that feels personal, flexible, and always evolving.",
        ),
      ]),
      image(await pic("image1.png"), "Staybil’s three services: body needs, road map, progress"),
      text("The Challenge", [
        paragraph(
          "Most wellness tools treat the body in pieces: one app for meals, another for workouts, another for sleep, each with its own charts and streaks to keep up with. Add AI to the mix and it can start to feel cold, clinical, or even intrusive.",
        ),
        paragraph(
          "The challenge was to present an intelligent wellness platform that feels warm and human, showing how everything connects while earning trust about something as personal as your body and mind.",
        ),
      ]),
      image(await pic("image2.png"), "A Staybil testimonial beside a nutrition tracking card"),
      text("The Approach:", [
        bullet("Sunlight over screens: ", "warm, golden-hour photography of real moments, resting, moving, and laughing, replaces the blue glow typical of AI products, so technology stays in the background."),
        bullet("An earthy, calming palette: ", "soft cream, sage, and warm brown, anchored by deep charcoal, give the brand a grounded, almost tactile feel."),
        bullet(
          "Four pillars, one connected system: ",
          "Conscious Nourishment, Mindful Movement, Self-Love Embodiment, and Restorative Alignment unfold as a numbered list, echoed by a logo of three interlocking rings.",
        ),
        bullet("Data as a quiet companion: ", "insights like a 30-day running streak or daily protein intake appear in soft, pill-shaped widgets that support the story instead of overwhelming it."),
        bullet("Honesty that builds trust: ", "the FAQ openly addresses privacy and limits, including that Staybil isn't meant to replace therapy or medical care, so people feel safe before they join."),
      ]),
      text("Full Preview", [
        paragraph("A closer look at the full Staybil website, from the sunlit hero to the final invitation to start a more balanced routine."),
        paragraph(
          "The page moves the way a good wellness journey should: first a feeling of calm, then a clear look at how the four pillars connect, and finally real stories and honest answers that turn curiosity into trust.",
        ),
      ]),
      image(await pic("landing.png"), "Staybil’s website, top to bottom", "wide"),
    ],
  },
  {
    slug: "continental",
    tags: ["Beverage", "Website", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        paragraph(
          "Continental is a functional beverage brand built on precision, flavor systems, and intentional design. Rather than a typical online store, its website reads like a modern culture publication, where every blend, ingredient, and detail is presented as part of a carefully engineered system.",
        ),
      ]),
      image(await pic("image1.png"), "Continental’s flavor list beside its cans, “Fluid architect with obsessive tastes”"),
      text("The Challenge", [
        paragraph(
          "Functional drinks compete in a loud category: bright shelves, bold health claims, and online stores that make every brand look interchangeable. Continental didn't want to be just another can in the cart.",
        ),
        paragraph(
          "The challenge was to build a website that sells a philosophy before a product, turning flavors, nutrition facts, and craft into a story worth exploring, without losing clarity or ease of browsing.",
        ),
      ]),
      image(await pic("image2.png"), "Continental’s product system, “Every can is a statement”"),
      text("The Approach:", [
        bullet("A monochrome stage: ", "deep blacks, clean whites, and a halftone print texture let the cans and their colors become the only bursts of energy on the page."),
        bullet("An index, not a menu: ", "sections are labeled [a] to [e] like chapters in a magazine, from Signature Blends to Philosophy, inviting visitors to read rather than just shop."),
        bullet("Flavor as a system: ", "five blends sit in a single, editorial list where the active flavor reveals its can, making the range feel engineered and complete."),
        bullet("Data as design: ", `an oversized "12 fl Oz" and a clean nutrition table turn product facts into typographic moments that reinforce the brand's precision.`),
        bullet("Statements with tension: ", 'oversized sans-serif lines like "Every can is a statement" and an edge-to-edge CONTINEN wordmark give the layout rhythm, confidence, and presence.'),
      ]),
      text("Full Preview", [
        paragraph("A closer look at the full Continental website, from the halftone hero to the oversized wordmark that closes the page."),
        paragraph(
          "Like flipping through a well-edited magazine, each chapter builds the brand from the inside out: the blends, the system behind them, and the philosophy that every detail is intentional and nothing is accidental.",
        ),
      ]),
      image(await pic("landing.png"), "Continental’s website, top to bottom", "wide"),
    ],
  },
  {
    slug: "statement",
    tags: ["Sports", "Community", "Website", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        paragraph(
          "Statement. is a cycling community for enthusiasts and professional riders who ride for more than the finish line. From weekly group rides to long-distance expeditions and performance workshops, the website captures the speed of the sport and the bond between the people who share the road.",
        ),
      ]),
      image(await pic("image1.png"), "Three Statement. ride cards: weekend ride, training session, adventure trip"),
      text("The Challenge", [
        paragraph(
          "Cycling communities often live in scattered group chats, generic club pages, and fitness apps full of numbers but little soul. Statement. needed a home that felt as thrilling as the ride itself, while still being practical enough to find a group ride, explore routes, or learn how to improve.",
        ),
        paragraph("The challenge was to balance raw emotion and adrenaline with a structured, easy-to-navigate experience for riders of every level."),
      ]),
      image(await pic("image2.png"), "A rider with camera stats beside a member card and the knowledge hub"),
      text("The Approach:", [
        bullet(
          "Motion in the type: ",
          'oversized, italic sans-serif headlines like "PUSHING LIMITS" lean forward like a rider in the drops, with the cyclist breaking through the letters to create depth and speed.',
        ),
        bullet("A dark road, lit in orange: ", "a deep black canvas lets vibrant orange jerseys, sunsets, and action photography burn through the layout."),
        bullet(
          "Rides told through data: ",
          "every group ride card pairs a photo with real numbers, elevation and distance, while the knowledge hub overlays camera and performance stats on the action.",
        ),
        bullet("Navigation that feels like a route: ", "compass points (NE, SW, SE) and numbered sections guide visitors through the page like waypoints on a map."),
        bullet(
          "A community with a voice: ",
          "two-tone statements and the words ride, bond, grow, dare, and explore turn membership into something you want to belong to, not just sign up for.",
        ),
      ]),
      text("Full Preview", [
        paragraph('A closer look at the full Statement. website, from the "PUSHING LIMITS" hero to the invitation to ride together.'),
        paragraph(
          "The page moves like a well-paced group ride: an explosive start, steady stretches of routes and knowledge, and a strong finish that brings everyone back to what matters most, the people you ride with.",
        ),
      ]),
      image(await pic("landing.png"), "Statement.’s website, top to bottom", "wide"),
    ],
  },
  {
    slug: "aethere",
    tags: ["Beauty", "E-Commerce", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        paragraph(
          "Aethere is a clean skincare brand for people who want fewer steps and better results. With minimal ingredients, maximum benefits, and nothing unnecessary, its products turn complicated routines into a few intentional rituals, and its website follows the same quiet, honest approach.",
        ),
      ]),
      image(await pic("image1.png"), "Aethere’s product page on a laptop"),
      text("The Challenge", [
        paragraph(
          `Modern skincare can feel exhausting: ten-step routines, confusing ingredient lists, and bold promises that are hard to trust. Aethere believes beauty should feel effortless, but saying "less is more" isn't enough when every brand claims to be clean.`,
        ),
        paragraph(
          "The challenge was to design a website that proves simplicity through clarity, showing exactly what's inside each product while keeping the shopping experience calm and uncluttered.",
        ),
      ]),
      image(await pic("image2.png"), "Aethere’s products, “Your essentials, reimagined”, on a tablet"),
      text("The Approach:", [
        bullet("Calm, honest portraits: ", "close-up, natural faces with minimal makeup set an unfiltered tone from the very first screen, letting real skin become the hero."),
        bullet(
          "Emphasis through italics: ",
          'a clean sans-serif paired with an elegant serif italic highlights the words that matter, "skin", "here", "care", guiding the eye without adding noise.',
        ),
        bullet(
          "Ingredients in plain sight: ",
          "a dedicated spotlight names each key active, like Ceramide NP, Panthenol, and Madecassoside, and explains what it does, turning transparency into a feature.",
        ),
        bullet(
          "Effortless shopping: ",
          'products sit in simple cards with a name, a one-line benefit, a price, and a single "Add to cart", while a running ticker and value strip handle offers quietly.',
        ),
        bullet("Proof that sounds human: ", "a customer story about simplifying a 10-step routine into three products captures the brand promise better than any claim could."),
      ]),
      text("Full Preview", [
        paragraph('A closer look at the full Aethere website, from the "Clean skin — starts here." hero to the final invitation to create something naturally beautiful.'),
        paragraph(
          "Like the routine it promotes, the page keeps only what's essential: a clear promise, honest ingredients, a short list of products, and the people whose skin proves it works.",
        ),
      ]),
      image(await pic("landing.png"), "Aethere’s website, top to bottom", "wide"),
    ],
  },
  {
    slug: "silence",
    create: { rank: "0|1000iw", title: "Silence - Skate Community Landing Page", keywords: ["skate", "community", "sports"] },
    tags: ["Sports", "Community", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        paragraph(
          "Most skatepark websites stop at opening hours and class schedules, while the culture that makes skateboarding special lives elsewhere: on the street, in zines, and on social feeds. Silence. wanted one place that captures both, practical enough to book a lesson and expressive enough to celebrate the art, history, and people behind the sport. The challenge was to bring that raw, rebellious energy to the web without losing clarity.",
        ),
      ]),
      image(await pic("image1.png"), "Silence.’s vintage collection, “dive into the past”"),
      text("The Challenge", [
        paragraph(
          "Skateboarding culture is loud, creative, and hard to pin down, while most skatepark sites feel like a timetable with a logo on top. Silence. needed a site that could book a lesson in a few taps and still feel like it was made by skaters.",
        ),
        paragraph(
          "The challenge was to turn a community, a shop, and a skatepark into one page with a single voice, bold enough for the culture yet clear enough for a parent booking their kid's first lesson.",
        ),
      ]),
      text("The Approach:", [
        bullet(
          "A wordmark that breaks the silence: ",
          'an oversized, lowercase "silence." in bright orange anchors the hero, playing with the irony of a quiet name for a loud community.',
        ),
        bullet(
          "Slashes as a signature: ",
          'forward slashes ("/ latest stories", "/ Lessons") act like grind marks across the layout, giving the type a sense of motion and attitude.',
        ),
        bullet(
          "Session-ready details: ",
          "a live date, time, and temperature in the header nod to real skating conditions, making the page feel connected to the park itself.",
        ),
        bullet(
          "Culture beyond the park: ",
          "the vintage collection, hand-signed decks, featured artists, and latest stories turn the site into a skate zine, not just a booking page.",
        ),
        bullet(
          "Orange, black, and white, nothing more: ",
          "a strict three-color palette keeps the bold layout cohesive while letting action photography bring the energy.",
        ),
      ]),
      image(await pic("laptop.png"), "Silence.’s lessons page on a laptop", "full"),
      text("Full Preview", [
        paragraph(`A closer look at the full Silence. landing page, from the airborne hero to the final "Let's Rollin!" sign-off.`),
        paragraph(
          "The page flows like a good session: it drops in with a bold first trick, finds its rhythm through facilities and programs, then digs into the culture with vintage decks, artists, and stories before rolling out loud.",
        ),
      ]),
      image(await pic("landing.png"), "Silence.’s website, top to bottom", "wide"),
    ],
  },
  {
    slug: "wellness-ecommerce",
    tags: ["Wellness", "E-Commerce", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        paragraph(
          "ECHO, short for Evolving Culture of Health & Ourselves, is a wellness store and community built on one simple belief: what you repeat becomes who you become. Instead of chasing trends, ECHO curates products that support long-term health and brings together people committed to small, steady habits.",
        ),
      ]),
      image(await pic("image1.png"), "ECHO’s rhythm section, “Real health come trough consistency not extreme”"),
      text("The Challenge", [
        paragraph(
          "The wellness market is crowded with quick fixes, viral supplements, and endless product grids that leave people more confused than healthy. ECHO wanted to sell differently: fewer, better products, backed by a community that values consistency over extremes.",
        ),
        paragraph(
          "The challenge was to design an e-commerce experience that feels calm and trustworthy, where shopping supports a long-term habit instead of a one-time impulse.",
        ),
      ]),
      text("The Approach:", [
        bullet(
          "Nature as the first impression: ",
          "wide, open landscapes of mountains and tall grass replace clinical product shots, setting a slow, grounded pace from the very first scroll.",
        ),
        bullet(
          "Forest green with a spark of yellow: ",
          "deep greens build trust and calm, while small lemon-yellow accents mark key moments, from stats to the four-petal brand mark.",
        ),
        bullet(
          "Curation you can see: ",
          'stats like "91% trust our curation over algorithm" and a "Curated wellness. No noise." product section make selectivity part of the brand promise.',
        ),
        bullet(
          "A rhythm, not a cart: ",
          "the Echo Rhythm introduces a guided assessment around energy cycles, recovery timing, and focus windows, helping people build a routine before they buy.",
        ),
        bullet(
          "Community at the center: ",
          'member counts, video stories from people practicing daily, and the line "We learn together. Move together. Reset together." turn customers into a movement.',
        ),
      ]),
      image(await pic("image2.png"), "ECHO’s product categories, from Daily Nutritions to Coffee, Tea & Drinks"),
      text("Full Preview", [
        paragraph("A closer look at the full ECHO website, from the mountain-top hero to the oversized wordmark that closes the page."),
        paragraph(
          "Each section builds on the last, like a habit repeated: first the philosophy, then the rhythm, then the products and the people, ending with an invitation to start actions that create lasting change.",
        ),
      ]),
      image(await pic("landing.png"), "ECHO’s website, top to bottom", "wide"),
    ],
  },
  {
    slug: "elevd",
    create: { rank: "0|1000jc", title: "Elevd.AI – Smart Living Landing Page", keywords: ["ai", "smart home", "architecture"] },
    tags: ["AI", "Smart Home", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        paragraph(
          "Elevd.AI is an AI co-designer for the home. It learns how you live, move, and feel, then helps shape spaces that adapt with you, from smarter layouts to mood-aware lighting. Whether you're building from scratch or reimagining a room, Elevd turns your daily life into the brief.",
        ),
      ]),
      text("The Challenge", [
        paragraph(
          `"Smart homes" usually mean more gadgets, more apps, and more settings to manage, technology that adds to life instead of fitting into it. And AI in architecture can easily feel cold or futuristic in a way that's hard to relate to.`,
        ),
        paragraph(
          "The challenge was to introduce an AI co-designer that feels human and grounded, showing that the real value isn't in the technology itself, but in a home that finally understands the people who live in it.",
        ),
      ]),
      text("The Approach:", [
        bullet(
          "Architecture first, AI second: ",
          "real, sunlit homes lead every section, with the AI shown through its impact on spaces rather than through dashboards or interfaces.",
        ),
        bullet(
          "Typography that evolves: ",
          'layered headlines like "elevd. smarter homes" and a logo card that shifts from "elevtd" to "elevd." visualize a design that learns and refines itself over time.',
        ),
        bullet(
          "People as the proof: ",
          '"How People Use elevd." pairs real names with everyday scenarios, a morning routine, a work-from-home setup, evening comfort, turning features into lived moments.',
        ),
        bullet(
          "Warm neutrals with a brick-orange accent: ",
          "soft whites, deep charcoal, and natural greens feel architectural and calm, while a single orange accent highlights moments of intelligence.",
        ),
        bullet(
          "A clear stance: ",
          'lines like "Homes imagined by people, perfected by AI" and "This is not a vision. This is now." position the product as a partner, not a replacement for human taste.',
        ),
      ]),
      image(await pic("laptop.png"), "Elevd.AI’s hero, “elevd. smarter homes”, on a laptop", "full"),
      text("Full Preview", [
        paragraph(
          'A closer look at the full Elevd.AI landing page, from the layered "elevd. smarter homes" hero to the final invitation to design spaces that think, learn, and evolve with you.',
        ),
        paragraph(
          "The page unfolds like a home tour: first the vision, then the philosophy behind it, and finally the people whose everyday routines show what living with an AI co-designer really feels like.",
        ),
      ]),
      image(await pic("landing.png"), "Elevd.AI’s website, top to bottom", "wide"),
    ],
  },
  {
    slug: "auralink",
    create: { rank: "0|1000js", title: "Auralink - AI-powered smart home device website", keywords: ["ai", "smart home", "iot"] },
    tags: ["SaaS", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        rich(
          ["Auralink"],
          " is an AI-powered smart home brand concept: smart lights, security systems, and thermostats that learn your habits and adapt on their own. We designed its website to make advanced technology feel calm, friendly, and instantly understandable. Soft 3D product visuals, a warm neutral palette with a fresh lime accent, and clear typography turn complex AI hardware into something people simply want in their homes. The site also switches between English and Indonesian, so every visitor reads it in their own language.",
        ),
      ]),
      image(await pic("image1.png"), "An Auralink device in hand, beside “$120M+ raised in Series B funding”"),
      text("The Challenge", [
        paragraph(
          "Smart home tech has a trust problem. Many people love the idea but worry it's complicated, cold, or intrusive, and most device websites make it worse with technical specs, dark sci-fi visuals, and jargon that speaks to engineers instead of families.",
        ),
        paragraph("We had to resolve three tensions:"),
        bullet("Advanced vs. approachable:", " AI that learns and adapts had to feel effortless, never intimidating."),
        bullet("Secure vs. warm:", " security is a core promise, but the brand couldn't feel like a surveillance system."),
        bullet("Many devices, one ecosystem:", " lights, security, and thermostats needed to read as one connected home, not a scattered catalog."),
      ]),
      text("The Approach:", [
        bullet("Products you want to touch.", " Soft, tactile 3D renders in warm neutrals present each device like a design object, not a gadget."),
        bullet(
          "Benefits before specs.",
          " Bento cards translate AI into everyday outcomes: devices that learn your habits, a connected ecosystem, and a home that's smart, safe, and secure.",
        ),
        bullet("One accent to guide the eye.", " A single lime highlight marks key actions and features, keeping the interface clean and focused."),
        bullet("A showroom, not a catalog.", ' A numbered product carousel lets visitors explore each device one at a time, with a clear "View Product" step.'),
        bullet("Real homes, real people.", " Testimonials from families and professionals, plus a bilingual EN/ID switch, make the technology feel close to home."),
      ]),
      image(await pic("image2.png"), "Auralink’s bento cards: AI devices, a connected ecosystem, smart and secure"),
      text("Full Preview", [
        paragraph(
          'The full Auralink website, from first glance to "Get started." Every section turns AI hardware into something calm, clear, and worth bringing home. Smart technology deserves a website that sells it just as smartly.',
        ),
      ]),
      image(await pic("landing.png"), "Auralink’s website, top to bottom", "wide"),
    ],
  },
  {
    slug: "le-friance",
    create: { rank: "0|1000k8", title: "Le Friance - Furniture E-commerce Website Design", keywords: ["furniture", "interior", "shop"] },
    tags: ["Furniture", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        rich(
          ["Le Friance"],
          " is a premium furniture brand built on craftsmanship, natural materials, and a fully modular design system. We designed its e-commerce website to sell more than chairs and tables: it tells the story of the materials, the makers, and the philosophy behind every piece. Immersive photography and editorial storytelling sit side by side with a clean, structured shopping experience, turning a furniture store into a brand people want to live with.",
        ),
      ]),
      image(await pic("image1.png"), "Le Friance’s hero, the LE FRIANCE wordmark under a workshop photo"),
      text("The Challenge", [
        paragraph(
          "Premium furniture is a considered purchase. Buyers want to feel the wood, understand the craft, and trust that a piece will last, yet most furniture websites reduce everything to a product grid and a price tag. For a brand whose value lies in materials, modularity, and longevity, that format undersells everything that makes it special.",
        ),
        paragraph("We had to resolve three tensions:"),
        bullet("Story vs. shopping:", " craftsmanship stories needed room to breathe without slowing down product discovery."),
        bullet("Premium vs. practical:", " a gallery-like feel, while sizes, finishes, and prices stay easy to compare."),
        bullet("Beautiful vs. responsible:", " modular, repairable, and traceable design had to feel like a luxury, not a lecture."),
      ]),
      text("The Approach:", [
        bullet("A name you can't miss.", " A towering LE FRIANCE wordmark frames the hero photography, giving the brand the presence of a design gallery from the first second."),
        bullet("Craft at the center.", ' Workshop photography and "from wood to chair" stories show the hands and materials behind each piece, building value before price.'),
        bullet("Shopping made effortless.", " Category tabs (Chair, Sofa, Lounge, Dining), clean product cards, and finish swatches keep browsing fast and comparison simple."),
        bullet(
          "Sustainability as a selling point.",
          " Modular parts, design for disassembly, and a digital passport for repairs and resale are presented as premium features, not fine print.",
        ),
        bullet("Warm, earthy, timeless.", " Deep walnut browns and soft cream tones mirror the materials themselves, so the website feels like the furniture it sells."),
      ]),
      image(await pic("image2.png"), "Le Friance’s collection cards, from a timeless chair to the Sculpted Wood Lounge Chair"),
      text("Full Preview", [
        paragraph(
          "The complete Le Friance experience, from towering wordmark to checkout. Every section lets the craft speak first, so the price never has to. Furniture built to last, and a website built to make people want it.",
        ),
      ]),
      image(await pic("landing.png"), "Le Friance’s website, top to bottom", "wide"),
    ],
  },
  {
    slug: "kindsight",
    create: { rank: "0|1000ko", title: "Kindsight - Fundraising Intelligence Platform Landing Page", keywords: ["saas", "nonprofit", "fundraising"] },
    tags: ["SaaS", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        paragraph(
          "A landing page concept for Kindsight, a fundraising intelligence platform that helps nonprofit teams find, understand, and engage their best donors. We reimagined how the platform presents itself: a premium SaaS website that balances trust, clarity, and data-driven storytelling through minimal UI, soft warm gradients, and a structured dashboard preview. Every section is built to make complex donor data feel simple and to move fundraising leaders one step closer to booking a demo.",
        ),
      ]),
      image(await pic("image1.png"), "Kindsight’s fundraising dashboard, tilted"),
      text("The Challenge", [
        paragraph(
          "Fundraising teams don't buy software for features. They buy it for impact. Yet enterprise SaaS sites in this space often feel cold and technical, burying the human mission behind data tables, jargon, and generic stock visuals.",
        ),
        paragraph("We had to resolve three tensions:"),
        bullet("Data vs. heart:", " a data-heavy product serving a deeply human mission, where neither could overshadow the other."),
        bullet("Enterprise vs. approachable:", " polished enough for large institutions, yet welcoming for smaller teams."),
        bullet("Insight vs. overload:", " donor metrics, AI insights, and pipeline stats had to feel clear in seconds, not overwhelming."),
      ]),
      text("The Approach:", [
        bullet(
          "Lead with the outcome.",
          ' "Fundraising Intelligence That Unlocks Opportunities" puts the promise first, with two clear paths: request a demo or watch an overview.',
        ),
        bullet(
          "Let the dashboard tell the story.",
          " A live fundraising dashboard (total raised, major gift pipeline, AI insights) sits right under the hero, so the product proves itself before any feature list.",
        ),
        bullet("Warmth as a trust signal.", " Soft peach gradients and a single orange accent replace cold enterprise blues, echoing generosity and care."),
        bullet("Built around people, not just numbers.", " Community, donor stories, and real faces sit alongside the metrics, keeping the mission at the center."),
        bullet("A clear path to the demo.", " Every section, from solutions to testimonials, quietly guides visitors toward one action: seeing Kindsight in action."),
      ]),
      image(await pic("image2.png"), "Kindsight’s major gift pipeline and donor reports"),
      text("Full Preview", [
        paragraph(
          "The full Kindsight landing page, from first headline to demo request. Every scroll turns complex donor data into a clear reason to act, without a single wasted section. Data that finally speaks human, and a design that makes people want to listen.",
        ),
      ]),
      image(await pic("landing.png"), "Kindsight’s website, top to bottom", "wide"),
    ],
  },
  {
    slug: "finora",
    create: { rank: "0|1000l4", title: "Finora - Manage Your Finance with Full Clarity", keywords: ["finance", "fintech", "ai", "dashboard"] },
    tags: ["SaaS", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        paragraph(
          "Finora is an AI-powered finance platform concept that turns the chaos of personal and business money into one clean, living dashboard covering income, goals, spending, and financial health in a single view. We designed both the analytics dashboard and its marketing website, so every promise on the landing page is backed by a real product screen. The result is a fintech website that feels as clear and calm as the product it sells.",
        ),
      ]),
      image(await pic("image1.png"), "Finora’s features, “Everything you need to master financial life”"),
      text("The Challenge", [
        paragraph(
          "Money is personal, and for most people it's also stressful. Finance apps often make it worse: dense tables, cold corporate visuals, and jargon that leaves users unsure whether the tool is meant for them.",
        ),
        paragraph("We had to resolve three tensions:"),
        bullet("Powerful vs. simple:", " AI insights, goal tracking, and analytics had to feel effortless, not technical."),
        bullet("Trust vs. warmth:", " a fintech brand must feel secure and credible without becoming cold or intimidating."),
        bullet("Many audiences, one message:", " freelancers, startup founders, and everyday savers each needed to see themselves in the product."),
      ]),
      text("The Approach:", [
        bullet(
          "Clarity you can see instantly.",
          " The full dashboard sits right below the headline, showing total balance, goal progress, and monthly expenses before visitors read a single feature.",
        ),
        bullet(
          "Elegance that builds trust.",
          ' A sharp sans-serif paired with an editorial italic serif ("with full clarity.") gives Finora a premium, human voice that stands out in fintech.',
        ),
        bullet("Calm violet, not corporate blue.", " Soft gradients and generous white space make finance feel lighter and more approachable."),
        bullet(
          "One product, every use case.",
          " Personal finance clarity, startup and side-project tracking, and goal-based saving plans are presented as tabs, so each audience quickly finds their story.",
        ),
        bullet("Features shown, not listed.", " Balance, performance, and AI recommendation cards preview real product moments instead of generic icons."),
      ]),
      image(await pic("laptop.png"), "Finora’s dashboard on a laptop, “Manage your finance with full clarity”", "full"),
      text("Full Preview", [
        // Figma had Papersky's text here (a leftover of a copied frame): a new text.
        paragraph(
          'A closer look at the full Finora website, from the "with full clarity." headline to the final call to action. Every section pairs a promise with a real product screen, so money finally feels clear, calm, and under control.',
        ),
      ]),
      image(await pic("landing.png"), "Finora’s website, top to bottom", "wide"),
    ],
  },
  {
    // A project of its own: "papersky" is the UI components dashboard (user, 22 Dec 2026).
    slug: "papersky-website",
    create: { rank: "0|1000lk", title: "Papersky - SaaS Website Design for Business Platforms", keywords: ["saas", "b2b", "analytics"] },
    tags: ["SaaS", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        paragraph(
          "Papersky is an all-in-one B2B SaaS platform that brings analytics, workflow automation, and scalable infrastructure into one place. We designed its marketing website to do what most SaaS sites struggle with: explain a powerful product in seconds. Oversized typography, real product interface previews, and a distinctive green identity turn complex capabilities into a clear, confident story that makes businesses want to sign up.",
        ),
      ]),
      image(await pic("image1.png"), "Papersky’s product overview and revenue cards"),
      text("The Challenge", [
        paragraph(
          "SaaS websites often fall into one of two traps: vague promises with no product in sight, or feature lists so dense that visitors leave before they understand the value. For a platform covering analytics, automation, and infrastructure, the risk of saying too much, or too little, was real.",
        ),
        paragraph("We had to resolve three tensions:"),
        bullet("Story vs. interface:", " the product had to be shown, not just described, without the page turning into a screenshot gallery."),
        bullet("Many features vs. one message:", " four core capabilities needed to land as one clear offer."),
        bullet("Familiar vs. memorable:", " a trustworthy B2B look that still stands out among blue, look-alike SaaS brands."),
      ]),
      text("The Approach:", [
        bullet(
          "A hero that owns the screen.",
          " Giant type over a cinematic green backdrop, with live product cards floating on top, makes Papersky recognizable from the very first frame.",
        ),
        bullet(
          "Show the product, everywhere.",
          " Real interface previews sit inside feature blocks, so every claim is backed by what users will actually see in the dashboard.",
        ),
        bullet(
          "Four pillars, one platform.",
          " SaaS Solutions, Smart Automation, Data Analytics, and Cloud Infrastructure are distilled into simple icons that explain the whole offer at a glance.",
        ),
        bullet(
          "Green that means business.",
          " Swapping the usual SaaS blue for a deep olive green, paired with rounded UI elements, gives the brand a calm, premium, and unmistakable identity.",
        ),
        bullet("Proof, then action.", ' Customer stories and result highlights build trust before a focused "start building" CTA closes the page.'),
      ]),
      image(await pic("laptop.png"), "Papersky’s hero, “Efficienly SaaS”, on a laptop", "full"),
      text("Full Preview", [
        paragraph(
          "Explore Papersky, a B2B SaaS site that connects product storytelling to the real interface from its cinematic hero and platform overview to feature previews, social proof, and a clear call to action.",
        ),
      ]),
      image(await pic("landing.png"), "Papersky’s website, top to bottom", "wide"),
    ],
  },
  {
    slug: "maka",
    create: { rank: "0|1000m0", title: "M@KA — Creative Agency Landing Page Design", keywords: ["agency", "creative", "studio"] },
    tags: ["Agency", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        paragraph(
          "M@KA is a creative agency built to stand out in a sea of sameness, and its website had to prove it in seconds. We designed an editorial-first landing page that blends oversized typography, bold red accents, and high-fashion photography into a digital magazine where the design itself becomes the agency's strongest portfolio piece. The result is a creative agency website that makes a statement before visitors even start scrolling.",
        ),
      ]),
      image(await pic("image1.png"), "M@KA’s numbers: 6+ years, 89+ clients, 120+ projects"),
      // Figma's Challenge and Approach were another project's (a subscription tracker): new texts (MAKA_NEW).
      text("The Challenge", [
        paragraph(
          "Creative agency websites tend to look alike: a showreel, a grid of logos, and the same promises about strategy and craft. For an agency that sells originality, blending in is the one thing it can't afford, yet a site that is all attitude leaves clients unsure what they would actually get.",
        ),
        paragraph("We had to resolve three tensions:"),
        bullet("Bold vs. readable:", " a loud, editorial look that still lets visitors find services, work, and contact details in seconds."),
        bullet("Portfolio vs. pitch:", " the work had to speak for itself without the page turning into a plain gallery."),
        bullet("Creative vs. credible:", " expressive enough to impress designers, grounded enough to win over business owners."),
      ]),
      text("The Approach:", [
        bullet("A wordmark as big as the idea.", " An oversized M@KA logotype anchors the hero and returns as M@KASTD in the footer, framing the page like a magazine cover."),
        bullet("Editorial grid, fashion imagery.", " Thin rules, numbered labels, and high-fashion photography give every section the rhythm of a printed spread."),
        bullet("Red that signals intent.", " A single bold red runs through the logo, tickers, and details, so the brand is recognizable at a glance."),
        bullet("Work told by year.", " Projects grouped by year, with client, date, and service, show range and consistency without a crowded grid."),
        bullet(
          "Proof, then a clear next step.",
          ' Stats like 6+ years, 89+ clients, and 120+ projects, a client quote, and "why choose" pillars lead to one action: connect with M@KA.',
        ),
      ]),
      image(await pic("image2.png"), "M@KA’s services and a red social media post"),
      text("Full Preview", [
        paragraph(
          "Explore M@KA’s fashion-magazine-inspired agency site, where bold branding, portfolio highlights, and social proof turn curiosity into project inquiries. Ready for a site that sells your creativity? Let’s build something great.",
        ),
      ]),
      image(await pic("landing.png"), "M@KA’s website, top to bottom", "wide"),
    ],
  },
  {
    slug: "spendiq",
    create: { rank: "0|1000mg", title: "SpendIQ - Personal Finance SaaS Website Design", keywords: ["finance", "subscriptions", "fintech", "dashboard"] },
    tags: ["SaaS", "Finance", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        paragraph(
          "SpendIQ is a subscription management platform that brings every recurring expense into one intelligent dashboard: track subscriptions, monitor billing dates, and spot unnecessary spending before it adds up. We designed both the product dashboard and its marketing website, so every promise on the landing page is backed by a real screen inside the product.",
        ),
      ]),
      image(await pic("image1.png"), "SpendIQ’s website screens, “Take Control of Every Subscription”"),
      text("The Challenge", [
        paragraph(
          "Most people don't know how much they spend on subscriptions. Charges are scattered across apps, cards, and accounts, free trials quietly turn into payments, and finance tools often feel either too technical or too generic to trust.",
        ),
        paragraph("We had to resolve three tensions:"),
        bullet("Show vs. tell:", " a dashboard product needs to be seen to be understood, but too many screens overwhelm a first-time visitor."),
        bullet("Serious vs. inviting:", " money demands trust and clarity, yet the brand had to feel modern enough to stand out in a crowded fintech space."),
        bullet("Explain vs. convert:", " visitors need answers about features, pricing, and security before signing up, without the page turning into a manual."),
      ]),
      image(await pic("image2.png"), "SpendIQ’s transaction history and subscription cards"),
      text("The Approach:", [
        bullet("Product as the hero.", " The real dashboard sits right under the headline, so visitors see exactly what they'll get within the first scroll."),
        bullet("Problem before solution.", " A dedicated section names the pain (too many subscriptions, unexpected charges) before features step in to solve it."),
        bullet(
          "One feature, one card.",
          " Monthly spend, subscription list, transactions, spending history, and account balance each get their own focused preview instead of one crowded screenshot.",
        ),
        bullet("Dark, but warm.", " A deep dark base with blue-violet accents and an editorial italic serif keeps the brand premium and human, not cold and corporate."),
        bullet("A clear path to sign-up.", " How it works, integrations, reviews, pricing, and FAQ answer every doubt in order, ending with one focused CTA."),
      ]),
      text("Full Preview", [
        paragraph(
          "A complete SpendIQ marketing website that turns a complex finance product into a simple story—from a clear hero and dashboard preview to features, onboarding, pricing, and FAQs, guiding visitors toward a free trial.",
        ),
      ]),
      image(await pic("landing.png"), "SpendIQ’s website, top to bottom", "wide"),
    ],
  },
  {
    slug: "the-lost-youth",
    create: { rank: "0|1000mw", title: "The Lost Youth - Streetwear E-commerce Website", keywords: ["streetwear", "fashion", "shop"] },
    tags: ["Fashion", "E-commerce", "Landing Page"],
    body: async (pic) => [
      text("Description", [
        paragraph(
          "A premium e-commerce experience designed for a contemporary streetwear brand, combining product discovery, editorial storytelling, and youth culture into one digital experience. The website goes beyond the traditional online store using brand manifesto, curated collections, community content, and bold photography to create a stronger connection between the brand and its audience.",
        ),
      ]),
      image(await pic("image1.png"), "The Lost Youth’s pages, from “Own the Moment.” to the collections"),
      text("The Challenge", [
        paragraph(
          "Streetwear buyers don't shop for basics. They shop for identity. Yet most fashion e-commerce sites look the same: endless product grids, discount banners, and no reason to care about the brand behind the clothes.",
        ),
        paragraph("We had to resolve three tensions:"),
        bullet("Story vs. sales:", " the brand needed room to speak, without pushing products out of reach."),
        bullet("Bold vs. usable:", " loud photography and big type, while browsing and checkout stay effortless."),
        bullet("Brand vs. community:", " the site had to feel like a culture to join, not just a catalog to scroll."),
      ]),
      image(await pic("image2.png"), "The Lost Youth’s collection list and the Storm Runner sneaker"),
      text("The Approach:", [
        bullet("Attitude first.", ` The page opens with "Own the Moment." and a brand manifesto, so visitors meet the brand's voice before any price tag.`),
        bullet("Editorial pacing.", " Oversized type, full-bleed photography, and section labels turn scrolling into reading a magazine."),
        bullet("Shopping without friction.", " Collections live in a clean list with item counts, and product cards appear exactly where interest peaks."),
        bullet(
          "Community as content.",
          " The Youth Collective and real customer stories give social proof a cultural voice, inviting visitors to become part of the story.",
        ),
      ]),
      image(await pic("laptop.png"), "The Lost Youth’s hero, “Own the Moment.”, on a laptop", "full"),
      text("Full Preview", [
        paragraph(
          "Explore THE LOST YOUTH® e-commerce experience, from its “Own the Moment.” hero and bold manifesto to curated collections, lookbooks, and community stories all leading from attitude to checkout.",
        ),
      ]),
      image(await pic("landing.png"), "The Lost Youth’s website, top to bottom", "wide"),
    ],
  },
];

// New projects go after the last one in the Studio's order (orderRank, a
// lexorank: "0|1000g8" was Chainlytics', 22 Dec 2026), 16 apart as the others.
const today = new Date().toISOString().slice(0, 10);

const mutations = [];
for (const page of PAGES) {
  if (ONLY.length && !ONLY.includes(page.slug)) continue;
  const pic = (file) => upload(page.slug, file);
  const header = await pic("header.png");
  const fields = { tags: page.tags, tools: ["figma"], headerImage: header, body: await page.body(pic) };
  const id = `project-${page.slug}`;
  if (page.create) {
    mutations.push({
      createIfNotExists: {
        _id: id,
        _type: "project",
        orderRank: page.create.rank,
        title: page.create.title,
        slug: { _type: "slug", current: page.slug },
        kind: "showcase",
        categories: [{ _type: "reference", _ref: "category-ui-ux", _key: "ui-ux" }],
        format: { _type: "reference", _ref: "format-landing-page" },
        keywords: page.create.keywords,
        cover: { ...header, hotspot: { _type: "sanity.imageHotspot", x: 0.5, y: 0.5, width: 1, height: 1 } },
        publishedAt: today,
        selected: false,
      },
    });
  }
  mutations.push({ patch: { id, set: fields } });
}

const response = await fetch(`${API}/data/mutate/${DATASET}?returnIds=true`, {
  method: "POST",
  headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
  body: JSON.stringify({ mutations }),
});
if (!response.ok) throw new Error(`mutate: ${response.status} ${await response.text()}`);
console.log("pages set", JSON.stringify(await response.json()));
