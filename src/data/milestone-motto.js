// Milestones, the receipt (Figma 2478:1415, 7 Dec 2026; was 1574:1160 with
// three counted figures) and Motto (Figma 2478:645 / 762 motto 1, 2478:889 /
// 1174 motto 2; 7 Dec 2026).
export const receipt = {
  lines: [
    { label: "Capital raised by clients", value: "$139M+" },
    { label: "Projects shipped", value: "120+" },
    { label: "Unicorn brands", value: "120+" },
    { label: "Standard sprint", value: "7 days" },
    { label: "First concept", value: "Day 3" },
  ],
  total: "Wonders",
};

// Each motto with the things lying around it (src/components/home/Motto.astro,
// src/js/motto-scroll.js). The accent turns into the gradient once tidied.
// scatter: where each thing lies before it is tidied, its centre in % of the
// screen and its turn in degrees: wide from Figma (1440 × 900), tall for
// phones and tablets held upright (no Figma). scale: its size when scattered
// against the tidy one (the folder is 98 × 108 there, 72.6 × 80 tidied).
// tape: the strip on a polaroid (Figma px on the 240 × 206 card): left, top,
// and its cut (a: the left end lower; flip: the right end lower; flat).
// The rows of the tidy layout are set in _motto.scss (order, breaks).
export const mottos = [
  {
    gradient: "185.8deg, #0b1550 18.901%, #496af8 52.394%, #81c4fb 80.933%",
    segments: [{ text: "Trendsetting Design", accent: true }, { text: ", Grounded in Logic." }],
    things: [
      { kind: "polaroid", key: "wellmo", image: "wellmo", caption: "WELLMO", tape: { left: 72, top: -13, cut: "a" }, scatter: { wide: [22.87, 21.97, 10.89], tall: [30, 15, 10.89] } },
      { kind: "polaroid", key: "beyond", image: "beyond", caption: "Beyond Boundaries", tape: { left: 72, top: -13, cut: "a" }, scatter: { wide: [71.35, 77.57, -7.17], tall: [66, 81, -7.17] } },
      { kind: "note", key: "day", scatter: { wide: [86.03, 22.8, 12.53], tall: [76, 17, 12.53] } },
      { kind: "ruler", key: "ruler", scatter: { wide: [9.66, 62.22, 64.76], tall: [16, 75, 64.76] } },
      { kind: "folder", key: "folder", scale: 1.35, scatter: { wide: [89.31, 76.44, 18.78], tall: [86, 63, 18.78] } },
    ],
  },
  {
    gradient: "191.48deg, #0b1550 18.901%, #496af8 52.394%, #81c4fb 80.933%",
    segments: [{ text: "Design to advocates and investors into " }, { text: "believers", accent: true }, { text: "." }],
    things: [
      { kind: "polaroid", key: "kidoo", image: "kidoo", caption: "Kidoo - Character Design", tape: { left: 71.53, top: -13.3, cut: "a" }, scatter: { wide: [17.24, 22.69, 14.77], tall: [30, 15, 14.77] } },
      { kind: "polaroid", key: "nexadash-phone", image: "nexadash-phone", caption: "NexaDash Sales Analytics & Revenue", tape: { left: 68.45, top: -9.73, cut: "flat" }, scatter: { wide: [18.83, 75.07, 13.78], tall: [28, 80, 13.78] } },
      { kind: "polaroid", key: "train", image: "train", caption: "Train Ticket Illustration", tape: { left: 26, top: -13.3, cut: "a" }, scatter: { wide: [86.45, 76.58, -16.1], tall: [72, 76, -16.1] } },
      { kind: "polaroid", key: "nexadash-dashboard", image: "nexadash-dashboard", caption: "NexaDash Sales Analytics & Revenue", tape: { left: 114, top: -13.3, cut: "flip" }, scatter: { wide: [80.7, 22.64, -22.28], tall: [72, 21, -22.28] } },
    ],
  },
];
