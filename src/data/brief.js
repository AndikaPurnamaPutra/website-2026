// The Brief section (src/components/home/Brief.astro, src/js/brief-drop.js):
// where the brief goes and the day the next sprint can start.
export const BRIEF_EMAIL = "owwstudio@gmail.com";

const ZONE = "Asia/Jakarta"; // the studio's day, Yogyakarta

// Next Monday in Yogyakarta, never today (on a Monday, the one after):
// { iso: "2026-12-14", label: "Monday, December 14" }.
export function nextMonday(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: ZONE, year: "numeric", month: "numeric", day: "numeric", weekday: "short" })
      .formatToParts(now)
      .map(({ type, value }) => [type, value]),
  );
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday);
  const ahead = ((8 - weekday) % 7) || 7;
  // Noon UTC on that day, so no zone moves it to another date.
  const date = new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day + ahead, 12));
  return {
    iso: date.toISOString().slice(0, 10),
    label: new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" }).format(date),
  };
}
