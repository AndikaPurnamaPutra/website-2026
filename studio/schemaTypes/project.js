// A project (Homepage → Our Work; src/components/WorkCarousel.astro).
// Recently Added: the newest by "Tanggal publish", automatically. Selected
// Work: the projects switched on, in the order dragged in the Studio
// (orderRank). The card is one 4:3 frame filled by the cover; the focus point
// (hotspot) decides which part shows. No alt text: the picture sits in the
// link beside the project's title, so it is decorative (alt="").
// Work page (/work, plan 42): the kind picks the section (Case Study, Live
// Sites, Design Showcase); the card's line reads first category · format ·
// year (of "Tanggal publish"); search looks in title, categories, format and
// keywords.
// Project page (/work/<slug>, Figma 2577:8874, 10 Dec 2026): its own tab
// "Halaman detail": the chips under the title (tags and tools), the large
// picture under the header and the page's blocks in any order (text, a
// picture as wide as the text or wider, a website in a tablet or on a
// laptop). Without
// blocks the page shows the header and the picture only.
import { defineArrayMember, defineField, defineType } from "sanity";
import { orderRankField, orderRankOrdering } from "@sanity/orderable-document-list";

const KINDS = { caseStudy: "Case Study", live: "Live Sites", showcase: "Design Showcase" };

// Tools with their own icon on the site (public/assets/icons/<value>.svg);
// others show as text.
const TOOLS = [
  { title: "Figma", value: "figma" },
  { title: "Framer", value: "framer" },
  { title: "Webflow", value: "webflow" },
  { title: "Adobe Illustrator", value: "illustrator" },
  { title: "Adobe Photoshop", value: "photoshop" },
  { title: "After Effects", value: "after-effects" },
  { title: "Blender", value: "blender" },
  { title: "Spline", value: "spline" },
];

// A block's text: paragraphs and bullet lists, bold for a lead-in (Figma's
// "The Approach").
const richText = defineField({
  name: "text",
  title: "Isi",
  type: "array",
  of: [
    defineArrayMember({
      type: "block",
      styles: [{ title: "Normal", value: "normal" }],
      lists: [{ title: "Bullet", value: "bullet" }],
      marks: { decorators: [{ title: "Tebal", value: "strong" }], annotations: [] },
    }),
  ],
  validation: (rule) => rule.required(),
});

const picture = (name, title, description) =>
  defineField({ name, title, type: "image", description, options: { hotspot: false }, validation: (rule) => rule.required() });

const BLOCKS = [
  defineArrayMember({
    name: "detailText",
    title: "Teks",
    type: "object",
    fields: [
      defineField({ name: "heading", title: "Judul", type: "string", description: "Mis. Description, The Challenge. Maksimal 60 karakter.", validation: (rule) => rule.required().max(60) }),
      richText,
    ],
    preview: { select: { title: "heading" }, prepare: ({ title }) => ({ title, subtitle: "Teks" }) },
  }),
  defineArrayMember({
    name: "detailImage",
    title: "Gambar",
    type: "object",
    fields: [
      picture("image", "Gambar", "Selebar teks: lebar minimal 1340px. Lebar dan selebar layar: lebar minimal 2260px. Boleh sangat panjang (mis. satu halaman website utuh); selebar layar biasanya 1440 × 1080 (mis. mockup laptop)."),
      defineField({
        name: "width",
        title: "Lebar",
        type: "string",
        options: { list: [{ title: "Selebar teks (670)", value: "text" }, { title: "Lebar (1130)", value: "wide" }, { title: "Selebar layar (1440)", value: "full" }], layout: "radio", direction: "horizontal" },
        initialValue: "text",
        validation: (rule) => rule.required(),
      }),
      defineField({ name: "alt", title: "Keterangan gambar (untuk pembaca layar)", type: "string", validation: (rule) => rule.max(140) }),
    ],
    preview: { select: { media: "image", width: "width", alt: "alt" }, prepare: ({ media, width, alt }) => ({ media, title: alt || "Gambar", subtitle: { wide: "Gambar · lebar", full: "Gambar · selebar layar" }[width] || "Gambar · selebar teks" }) },
  }),
  defineArrayMember({
    name: "detailTablet",
    title: "Website di tablet",
    type: "object",
    fields: [
      picture("image", "Tangkapan halaman website", "Satu halaman website utuh dari atas ke bawah, lebar minimal 2230px. Isinya bergulir di layar tablet saat halaman di-scroll."),
      defineField({ name: "alt", title: "Keterangan gambar (untuk pembaca layar)", type: "string", validation: (rule) => rule.max(140) }),
    ],
    preview: { select: { media: "image", alt: "alt" }, prepare: ({ media, alt }) => ({ media, title: alt || "Website di tablet", subtitle: "Tablet" }) },
  }),
  // A laptop on a sofa, as wide as the window (Figma 2779:3110, Sustain):
  // the photo is the site's own; the screen shows the top of this picture,
  // tilted onto the laptop's screen by the site.
  defineArrayMember({
    name: "detailLaptop",
    title: "Website di laptop",
    type: "object",
    fields: [
      picture("image", "Tangkapan halaman website", "Bagian atas halaman website (mis. hero-nya), lebar minimal 2260px. Layar laptop menampilkan bagian atasnya, dengan perbandingan 1440 × 931; sisanya terpotong."),
      defineField({ name: "alt", title: "Keterangan gambar (untuk pembaca layar)", type: "string", validation: (rule) => rule.max(140) }),
    ],
    preview: { select: { media: "image", alt: "alt" }, prepare: ({ media, alt }) => ({ media, title: alt || "Website di laptop", subtitle: "Laptop" }) },
  }),
];

export const project = defineType({
  name: "project",
  title: "Project",
  type: "document",
  orderings: [orderRankOrdering, { title: "Tanggal publish (terbaru)", name: "publishedAtDesc", by: [{ field: "publishedAt", direction: "desc" }] }],
  groups: [
    { name: "card", title: "Kartu", default: true },
    { name: "detail", title: "Halaman detail" },
  ],
  fields: [
    // The card (Homepage, Work page): the first tab.
    ...[
    orderRankField({ type: "project", newItemPosition: "after" }),
    defineField({
      name: "title",
      title: "Judul",
      type: "string",
      description: "Maksimal 60 karakter (satu baris di bawah kartu).",
      validation: (rule) => rule.required().max(60),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      description: "Alamat halaman project: /work/<slug>. Klik Generate. Jangan diubah setelah dibagikan (alamat lama tidak berlaku lagi).",
      options: { source: "title", maxLength: 80 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "categories",
      title: "Category",
      type: "array",
      of: [{ type: "reference", to: [{ type: "category" }] }],
      validation: (rule) => rule.required().min(1).unique(),
    }),
    defineField({
      name: "kind",
      title: "Jenis",
      type: "string",
      description: "Menentukan section di halaman Work.",
      options: {
        list: [
          { title: "Case Study", value: "caseStudy" },
          { title: "Live Sites", value: "live" },
          { title: "Design Showcase", value: "showcase" },
        ],
        layout: "radio",
        direction: "horizontal",
      },
      initialValue: "showcase",
      validation: (rule) => rule.required(),
    }),
    // A Design Showcase or Case Study shown in Live Sites too (user, 22 Dec
    // 2026): one document, one page; scripts/cms.mjs lists it in both.
    defineField({
      name: "alsoLive",
      title: "Juga tampil di Live Sites",
      type: "boolean",
      description: "Centang agar project ini juga muncul di tab Live Sites (dengan label Live), selain di jenisnya sendiri. Datanya dan halaman detailnya tetap satu.",
      initialValue: false,
      hidden: ({ parent }) => parent?.kind === "live",
    }),
    defineField({
      name: "format",
      title: "Format",
      type: "reference",
      to: [{ type: "format" }],
      description: "Mis. Landing Page, Mobile App. Boleh kosong (mis. Branding).",
    }),
    defineField({
      name: "liveUrl",
      title: "Alamat website live",
      type: "url",
      // Every kind (user, 11 Dec 2026): a Design Showcase or Case Study may
      // have a live site too; required only for Live Sites.
      description: "Tombol Visit di halaman project membuka alamat ini di tab baru. Wajib untuk Live Sites; boleh kosong untuk jenis lain (tombol Visit tidak tampil).",
      validation: (rule) =>
        rule.uri({ scheme: ["https", "http"] }).custom((value, { parent }) => (parent?.kind === "live" && !value ? "Wajib untuk Live Sites." : true)),
    }),
    defineField({
      name: "keywords",
      title: "Kata kunci pencarian",
      type: "array",
      of: [{ type: "string", validation: (rule) => rule.max(30) }],
      options: { layout: "tags" },
      description: "Kata yang mungkin dicari pengunjung tetapi tidak ada di judul, mis. bank, fintech, kesehatan. Maks. 8.",
      validation: (rule) => rule.max(8).unique(),
    }),
    defineField({
      name: "cover",
      title: "Cover",
      type: "image",
      options: { hotspot: true },
      description: "Sebaiknya 4:3, lebar minimal 1200px. Klik bagian penting gambar (titik fokus): kartu memotong gambar menjadi 4:3 di sekitarnya.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "video",
      title: "Video cover (MP4, opsional)",
      type: "file",
      options: { accept: "video/mp4" },
      description:
        "Kalau diisi, kartu Case Study di halaman Work memutar video ini (tanpa suara, berulang) menggantikan cover. Cover tetap wajib: tampil sebelum video berjalan, di homepage dan di Selected Work. MP4, sebaiknya di bawah 8 MB.",
      hidden: ({ parent }) => parent?.kind !== "caseStudy",
    }),
    defineField({
      name: "publishedAt",
      title: "Tanggal publish",
      type: "date",
      description: "Recently Added menampilkan project terbaru menurut tanggal ini. Tahunnya tampil di kartu halaman Work.",
      initialValue: () => new Date().toISOString().slice(0, 10),
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "selected",
      title: "Tampilkan di Selected Work",
      type: "boolean",
      description: "Di homepage dan halaman Work. Urutannya mengikuti urutan (drag) di daftar Projects. Tampil 4–10 project.",
      initialValue: false,
    }),
    ].map((field) => ({ group: "card", ...field })),
    defineField({
      name: "tags",
      title: "Tag",
      type: "array",
      of: [{ type: "string", validation: (rule) => rule.max(24) }],
      options: { layout: "tags" },
      description: "Kapsul di bawah judul, mis. Banking, Landing Page. Maks. 4.",
      group: "detail",
      validation: (rule) => rule.max(4).unique(),
    }),
    defineField({
      name: "tools",
      title: "Tools",
      type: "array",
      of: [{ type: "string" }],
      options: { list: TOOLS },
      description: "Tampil sesudah tag, dengan ikonnya. Maks. 3.",
      group: "detail",
      validation: (rule) => rule.max(3).unique(),
    }),
    defineField({
      name: "headerImage",
      title: "Gambar besar",
      type: "image",
      options: { hotspot: true },
      description: "Di bawah judul, 1130 × 680 (5:3), lebar minimal 2260px. Kosong: memakai cover.",
      group: "detail",
    }),
    defineField({
      name: "body",
      title: "Isi halaman",
      type: "array",
      of: BLOCKS,
      description: "Blok-blok halaman, urutannya bisa di-drag. Teks dan gambar selebar teks yang berurutan tampil sebagai satu kolom.",
      group: "detail",
    }),
  ],
  preview: {
    select: { title: "title", media: "cover", date: "publishedAt", selected: "selected", kind: "kind" },
    prepare: ({ title, media, date, selected, kind }) => ({
      title,
      media,
      subtitle: [KINDS[kind], date, selected && "Selected Work"].filter(Boolean).join(" · "),
    }),
  },
});
