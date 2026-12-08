// One Figma pixel in CSS px, the same as --px in _tokens.scss: 1× at the
// 1440px design width, scaled with the viewport between 1024px (0.711×) and
// 1600px (1.111×), where the page stops growing.
// Tablet (744–1023) and mobile (< 744) have frames of their own (834 and
// 390; docs/implementation/32-responsive.md).
export const designPx = () => {
  const w = window.innerWidth;
  if (w < 744) return Math.min(Math.max(w, 320), 480) / 390;
  if (w < 1024) return w / 834;
  return Math.min(w, 1600) / 1440;
};

// One Figma pixel for type, the same as --type-px in _tokens.scss (rem-based:
// follows the root font size the visitor set in the browser).
export const typePx = () => {
  const w = window.innerWidth;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
  // Tablet and mobile: the browser's own size.
  if (w < 1024) return rem;
  const value = Math.min(rem + (w - 1440) / 1440, rem + ((w - 1440) * 0.2) / 1120);
  return Math.min(Math.max(value, (rem * 1280) / 1440), rem + 160 / 5760);
};
