import gsap from "gsap";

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
  const motion = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const usCard = card.querySelector("[data-city-card-us]");
  const youCard = card.querySelector("[data-city-card-you]");
  const usClock = card.querySelector("[data-clock-us]");
  const usStatus = card.querySelector("[data-status-us]");
  const usText = usStatus.querySelector("[data-status-text]");
  const youCity = card.querySelector("[data-city-you]");
  const youClock = card.querySelector("[data-clock-you]");
  const youStatusEl = card.querySelector("[data-status-you]");
  // The clocks tick (user, 9 Dec 2026): the colon blinks every second, and
  // as a minute turns the figures that change rise out and the new ones
  // rise in. Plain text with reduced motion.
  const faces = motion ? [usClock, youClock].map(createClockFace) : null;
  const setTime = (i, el, time) => (faces ? faces[i].set(time) : (el.textContent = time));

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
    setTime(0, usClock, us.time);
    usText.textContent = working ? "Working now" : "Away";
    usStatus.toggleAttribute("data-away", !working);
    usCard.toggleAttribute("data-night", isNight(us.hour));

    const you = parts(own, now);
    youCity.textContent = city;
    setTime(1, youClock, you.time);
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
    faces?.forEach((face) => face.revert());
  };
}

// A clock's face: each figure in a window one figure high, the colon
// between (blinking, _statement.scss); the time read whole from a hidden
// copy. A figure that changes rises out of its window as the new one rises
// in after it.
const TICK = 0.6; // s a figure takes to change
const TICK_STAGGER = 0.06; // s between figures changing together

function createClockFace(el) {
  const reading = document.createElement("span");
  reading.className = "visually-hidden";
  const face = document.createElement("span");
  face.className = "clock-face";
  face.setAttribute("aria-hidden", "true");
  el.replaceChildren(reading, face);

  let time = "";
  let shape = "";
  let cells = [];
  const figure = (value) => {
    const span = document.createElement("span");
    span.className = "clock-face__figure";
    span.textContent = value;
    return span;
  };
  const build = () => {
    shape = time.replace(/\d/g, "0");
    face.replaceChildren();
    cells = [...time].flatMap((char) => {
      if (!/\d/.test(char)) {
        const colon = document.createElement("span");
        colon.className = "clock-face__colon";
        colon.textContent = char;
        face.append(colon);
        return [];
      }
      const cell = document.createElement("span");
      cell.className = "clock-face__cell";
      const sizer = document.createElement("span");
      sizer.className = "clock-face__sizer";
      sizer.textContent = "0";
      const shown = figure(char);
      cell.append(sizer, shown);
      face.append(cell);
      return [{ cell, shown, value: char }];
    });
  };
  const change = (cell, value, delay) => {
    const old = cell.shown;
    const next = figure(value);
    cell.cell.append(next);
    cell.shown = next;
    cell.value = value;
    gsap.to(old, { yPercent: -100, duration: TICK, ease: "power3.inOut", delay, onComplete: () => old.remove() });
    gsap.fromTo(next, { yPercent: 100 }, { yPercent: 0, duration: TICK, ease: "power3.inOut", delay });
  };

  return {
    set: (next) => {
      const first = !time;
      time = next;
      reading.textContent = next;
      if (first || next.replace(/\d/g, "0") !== shape) return build();
      let n = 0;
      [...next].filter((char) => /\d/.test(char)).forEach((value, i) => {
        if (value !== cells[i].value) change(cells[i], value, n++ * TICK_STAGGER);
      });
    },
    revert: () => {
      cells.forEach(({ cell }) => gsap.killTweensOf(cell.children));
      el.textContent = time;
    },
  };
}
