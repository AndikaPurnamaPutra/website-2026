// The clocks in section 2 (Figma Story 2425:132; user decision, 4 Dec
// 2026: live): Yogyakarta (us) and the visitor's own city (you), from the
// browser's time zone, each with what it is likely doing at that hour.
// A visitor in our own time zone sees Brisbane, Figma's example, as the
// point is the hours between us. Updated at the start of every minute.
const US = "Asia/Jakarta";
const EXAMPLE = "Australia/Brisbane";
// Our working hours, Monday to Friday (the card says we start at 9:00).
const WORK_FROM = 9;
const WORK_TO = 18;

const parts = (zone, date) => {
  const values = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short" })
      .formatToParts(date)
      .map(({ type, value }) => [type, value]),
  );
  return { hour: Number(values.hour), time: `${values.hour}:${values.minute}`, weekend: values.weekday === "Sat" || values.weekday === "Sun" };
};

// "America/New_York" → "New York"; "America/Argentina/Buenos_Aires" → "Buenos Aires".
const cityOf = (zone) => zone.split("/").at(-1).replaceAll("_", " ");

const offsetOf = (zone, date) => {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "longOffset" })
    .formatToParts(date)
    .find(({ type }) => type === "timeZoneName").value;
  return name;
};

// What the visitor is likely doing at that hour.
const youStatus = (hour) => (hour < 7 || hour >= 22 ? "Sleeping" : hour < 18 ? "In Meetings" : "Off work");

export function initStatementClocks() {
  const card = document.querySelector("[data-clocks]");
  if (!card) return () => {};
  const usClock = card.querySelector("[data-clock-us]");
  const usStatus = card.querySelector("[data-status-us]");
  const usText = usStatus.querySelector("[data-status-text]");
  const youCity = card.querySelector("[data-city-you]");
  const youClock = card.querySelector("[data-clock-you]");
  const youStatusEl = card.querySelector("[data-status-you]");

  let own = EXAMPLE;
  try {
    own = Intl.DateTimeFormat().resolvedOptions().timeZone || EXAMPLE;
  } catch {}

  let timer;
  const update = () => {
    const now = new Date();
    const zone = own === US || offsetOf(own, now) === offsetOf(US, now) ? EXAMPLE : own;

    const us = parts(US, now);
    const working = !us.weekend && us.hour >= WORK_FROM && us.hour < WORK_TO;
    usClock.textContent = us.time;
    usText.textContent = working ? "Working now" : "Away";
    usStatus.toggleAttribute("data-away", !working);

    const you = parts(zone, now);
    youCity.textContent = cityOf(zone);
    youClock.textContent = you.time;
    youStatusEl.textContent = youStatus(you.hour);

    timer = setTimeout(update, 60000 - (now.getTime() % 60000));
  };
  update();

  return () => clearTimeout(timer);
}
