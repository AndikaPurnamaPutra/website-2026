// The clocks in section 2 (Figma Story 2425:132; user decision, 4 Dec
// 2026: live): Yogyakarta (us) and the visitor's own city (you), from the
// browser's time zone, each with what it is likely doing at that hour.
// A visitor in our own time zone sees their own city and our time too (user,
// 7 Dec 2026); Brisbane, Figma's example, only when the browser gives no
// time zone. Updated at the start of every minute.
// The city's name comes from the IP address when Vercel knows it
// (api/location.js; user, 7 Dec 2026): "Yogyakarta" rather than the time
// zone's "Jakarta". The time stays the browser's own. Until the answer comes,
// or without one, the time zone's city.
const US = "Asia/Jakarta";
const EXAMPLE = "Australia/Brisbane";
// Our working hours, Monday to Friday (the card says we start at 9:00).
const WORK_FROM = 9;
const WORK_TO = 18;
// Night on a card (its dark look): from 18:00 to 06:00 there.
const isNight = (hour) => hour < 6 || hour >= 18;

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

// The same UTC offset now (a VPN puts the IP address somewhere else).
const sameOffset = (a, b, date) => {
  const offset = (zone) =>
    new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "longOffset" })
      .formatToParts(date)
      .find(({ type }) => type === "timeZoneName").value;
  try {
    return offset(a) === offset(b);
  } catch {
    return false;
  }
};

// What the visitor is likely doing at that hour.
const youStatus = (hour) => (hour < 7 || hour >= 22 ? "Sleeping" : hour < 18 ? "In Meetings" : "Off work");

export function initStatementClocks() {
  const card = document.querySelector("[data-clocks]");
  if (!card) return () => {};
  const usCard = card.querySelector("[data-city-card-us]");
  const youCard = card.querySelector("[data-city-card-you]");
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

  let city = cityOf(own);
  let timer;
  const update = () => {
    const now = new Date();

    const us = parts(US, now);
    const working = !us.weekend && us.hour >= WORK_FROM && us.hour < WORK_TO;
    usClock.textContent = us.time;
    usText.textContent = working ? "Working now" : "Away";
    usStatus.toggleAttribute("data-away", !working);
    usCard.toggleAttribute("data-night", isNight(us.hour));

    const you = parts(own, now);
    youCity.textContent = city;
    youClock.textContent = you.time;
    youStatusEl.textContent = youStatus(you.hour);
    youCard.toggleAttribute("data-night", isNight(you.hour));

    timer = setTimeout(update, 60000 - (now.getTime() % 60000));
  };
  update();

  // The IP's city, if it lies in the browser's time zone (else the IP is a
  // VPN's or a proxy's, and the name would not match the time).
  const request = new AbortController();
  const giveUp = setTimeout(() => request.abort(), 4000);
  fetch("/api/location", { signal: request.signal })
    .then((response) => (response.ok ? response.json() : null))
    .then((found) => {
      if (!found?.city) return;
      if (found.timeZone && !sameOffset(found.timeZone, own, new Date())) return;
      city = found.city;
      youCity.textContent = city;
    })
    .catch(() => {})
    .finally(() => clearTimeout(giveUp));

  return () => {
    clearTimeout(timer);
    clearTimeout(giveUp);
    request.abort();
  };
}
