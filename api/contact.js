// Contact form → Sanity, then an email to the studio
// (docs/implementation/44-contact-inbox.md).
// A Vercel Function: the browser posts the form here, and this writes a
// "message" document with a write token that never reaches the browser.
// The dataset is public, so the document id starts with "inbox.": Sanity
// never shows documents with a dot in their id without a token, only the
// Studio (logged in) sees them. The email (Resend) is a notice only: when it
// fails, the message is still saved.
const PROJECT = "ao8vrenr";
const DATASET = "production";
const API = `https://${PROJECT}.api.sanity.io/v2025-02-19`;
const MAX_FILE = 4 * 1024 * 1024; // a Vercel Function takes up to 4.5 MB in all
const MIN_SECONDS = 3; // a person takes longer to fill the form in
const PER_SENDER_HOUR = 5; // messages one sender can send in an hour
const EMAILS_HOUR = 20; // past this many messages in an hour, no more emails

const text = (value, max) => String(value ?? "").trim().slice(0, max);
const reply = (status, body) => Response.json(body, { status });
const escape = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

async function hash(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

export async function POST(request) {
  const token = process.env.SANITY_WRITE_TOKEN;
  if (!token) return reply(500, { error: "not set up" });
  const auth = { Authorization: `Bearer ${token}` };

  let form;
  try {
    form = await request.formData();
  } catch {
    return reply(400, { error: "bad form" });
  }
  // Bots: the hidden field is filled, or the form is sent in a blink. They
  // are told it went through, so they do not try again.
  const started = Number(form.get("started"));
  if (text(form.get("website"), 200) || !started || Date.now() - started < MIN_SECONDS * 1000) return reply(200, { ok: true });

  const message = {
    _type: "message",
    company: text(form.get("company"), 120),
    name: text(form.get("name"), 120),
    email: text(form.get("email"), 200),
    scope: form.getAll("scope").map((value) => text(value, 60)).slice(0, 10),
    budget: text(form.get("budget"), 60),
    type: text(form.get("type"), 60),
    turnaround: text(form.get("turnaround"), 60),
    deadline: text(form.get("deadline"), 120),
    message: text(form.get("message"), 200),
    sentAt: new Date().toISOString(),
  };
  if (!message.company || !message.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(message.email) || !message.scope.length || !message.type) {
    return reply(400, { error: "missing fields" });
  }

  // How many messages came in the last hour, in all and from this sender
  // (known by a hash of the IP address, not the address itself).
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  message.sender = await hash(`${ip}|${token.slice(-8)}`);
  const since = new Date(Date.now() - 3600 * 1000).toISOString();
  const query = `{"all": count(*[_type == "message" && sentAt > $since]), "sender": count(*[_type == "message" && sentAt > $since && sender == $sender])}`;
  const params = new URLSearchParams({ query, $since: JSON.stringify(since), $sender: JSON.stringify(message.sender), perspective: "raw" });
  const counts = await fetch(`${API}/data/query/${DATASET}?${params}`, { headers: auth })
    .then((response) => (response.ok ? response.json() : null))
    .then((body) => body?.result)
    .catch(() => null);
  if (counts && counts.sender >= PER_SENDER_HOUR) return reply(429, { error: "too many" });

  let fileUrl = "";
  const file = form.get("attachment");
  if (file && typeof file === "object" && file.size) {
    if (file.size > MAX_FILE) return reply(413, { error: "file too big" });
    const name = encodeURIComponent(text(file.name, 120) || "attachment");
    const upload = await fetch(`${API}/assets/files/${DATASET}?filename=${name}`, {
      method: "POST",
      headers: { ...auth, "Content-Type": file.type || "application/octet-stream" },
      body: await file.arrayBuffer(),
    });
    if (!upload.ok) return reply(502, { error: "upload failed" });
    const { document } = await upload.json();
    fileUrl = document.url ?? "";
    message.attachment = { _type: "file", asset: { _type: "reference", _ref: document._id } };
  }

  const save = await fetch(`${API}/data/mutate/${DATASET}`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ mutations: [{ create: { _id: `inbox.${crypto.randomUUID()}`, ...message } }] }),
  });
  if (!save.ok) return reply(502, { error: "save failed" });

  if (counts && counts.all < EMAILS_HOUR) await notify(message, fileUrl).catch(() => {});
  return reply(200, { ok: true });
}

// The email to the studio; Reply goes to the sender.
async function notify(message, fileUrl) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const rows = [
    ["Name", message.name],
    ["Company", message.company],
    ["Email", message.email],
    ["Project Scope", message.scope.join(", ")],
    ["Budget (USD)", message.budget],
    ["Project Type", message.type],
    ["Turnaround", message.turnaround],
    ["Deadline", message.deadline],
    ["Message", message.message],
  ].filter(([, value]) => value);
  const html = `<table cellpadding="6" style="font-family:sans-serif;font-size:14px">${rows
    .map(([label, value]) => `<tr><td style="color:#777;vertical-align:top">${label}</td><td style="white-space:pre-wrap">${escape(value)}</td></tr>`)
    .join("")}${fileUrl ? `<tr><td style="color:#777">Attachment</td><td><a href="${escape(fileUrl)}">Open file</a></td></tr>` : ""}</table>
<p style="font-family:sans-serif;font-size:13px;color:#777">Also saved in the Studio: https://oww.sanity.studio (Pesan masuk).</p>`;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM || "OWW Website <onboarding@resend.dev>",
      to: [process.env.CONTACT_TO || "owwstudio@gmail.com"],
      reply_to: message.email,
      subject: `New project inquiry: ${message.name} (${message.company})`.slice(0, 150),
      html,
    }),
  });
  if (!response.ok) throw new Error(`resend ${response.status}`);
}
