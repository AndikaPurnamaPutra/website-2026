// Contact form → Sanity, then an email to the studio
// (docs/implementation/44-contact-inbox.md).
// A Vercel Function: the browser posts the form here, and this writes a
// "message" document with a write token that never reaches the browser.
// The dataset is public, so the document id starts with "inbox.": Sanity
// never shows documents with a dot in their id without a token, only the
// Studio (logged in) sees them. The email (Resend) is a notice only: when it
// fails, the message is still saved.
import { BANNER } from "./_email-banner.js";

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

// The email to the studio (docs/implementation/44-contact-inbox.md): the
// site's black and white, tables and inline styles (what email apps read).
// Reply goes to the sender.
export function emailContent(message, fileUrl) {
  const date = new Date(message.sentAt).toLocaleString("en-GB", { timeZone: "Asia/Jakarta", dateStyle: "long", timeStyle: "short" });
  const rows = [
    ["Company", message.company],
    ["Name", message.name],
    ["Email", message.email],
    ["Project Scope", message.scope.join(", ")],
    ["Budget (USD)", message.budget],
    ["Project Type", message.type],
    ["Turnaround", message.turnaround === "Others" && message.deadline ? message.deadline : message.turnaround],
  ].filter(([, value]) => value);
  const font = "font-family:Helvetica,Arial,sans-serif;";
  const button = (href, label, dark) =>
    `<a href="${escape(href)}" style="${font}display:inline-block;padding:12px 22px;border-radius:999px;font-size:14px;font-weight:600;text-decoration:none;${
      dark ? "background:#111111;color:#ffffff;border:1px solid #111111;" : "background:#ffffff;color:#111111;border:1px solid #d6d6d6;"
    }">${label}</a>`;
  const replyHref = `mailto:${message.email}?subject=${encodeURIComponent(`Re: your project with One Week Wonders`)}`;

  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#f2f2f2;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f2f2;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;">
  <tr><td style="background:#111111;line-height:0;font-size:0;"><img src="cid:banner" width="600" alt="One Week Wonders. Proven by 400+ clients, expertise you can trust." style="display:block;width:100%;max-width:600px;height:auto;border:0;"></td></tr>
  <tr><td style="background:#111111;padding:28px 32px;">
    <p style="${font}margin:0;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#a0a0a0;">One Week Wonders · Website</p>
    <h1 style="${font}margin:8px 0 0;font-size:26px;line-height:1.2;font-weight:600;color:#ffffff;">New project inquiry</h1>
    <p style="${font}margin:8px 0 0;font-size:14px;color:#a0a0a0;">${escape(date)} WIB</p>
  </td></tr>
  <tr><td style="padding:28px 32px 8px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows
      .map(
        ([label, value]) =>
          `<tr><td style="${font}padding:10px 0;border-bottom:1px solid #ececec;width:38%;font-size:13px;color:#777777;vertical-align:top;">${label}</td><td style="${font}padding:10px 0;border-bottom:1px solid #ececec;font-size:15px;color:#111111;vertical-align:top;">${
            label === "Email" ? `<a href="mailto:${escape(value)}" style="color:#111111;">${escape(value)}</a>` : escape(value)
          }</td></tr>`,
      )
      .join("")}</table>
  </td></tr>${
    message.message
      ? `
  <tr><td style="padding:20px 32px 0;">
    <p style="${font}margin:0 0 8px;font-size:13px;color:#777777;">About the project</p>
    <div style="${font}padding:16px 18px;background:#f6f6f6;border-radius:12px;font-size:15px;line-height:1.55;color:#111111;white-space:pre-wrap;">${escape(message.message)}</div>
  </td></tr>`
      : ""
  }
  <tr><td style="padding:28px 32px 32px;">
    ${button(replyHref, `Reply to ${escape(message.name)}`, true)}${fileUrl ? `&nbsp;&nbsp;${button(fileUrl, "Open attachment", false)}` : ""}
  </td></tr>
  <tr><td style="padding:18px 32px;border-top:1px solid #ececec;">
    <p style="${font}margin:0;font-size:12px;line-height:1.5;color:#999999;">Sent from the Contact form. Also saved in the Studio: <a href="https://oww.sanity.studio" style="color:#777777;">oww.sanity.studio</a> → Pesan masuk.</p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;

  const textVersion = [
    "New project inquiry",
    `${date} WIB`,
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    ...(message.message ? ["", "About the project:", message.message] : []),
    ...(fileUrl ? ["", `Attachment: ${fileUrl}`] : []),
    "",
    "Also saved in the Studio: https://oww.sanity.studio (Pesan masuk)",
  ].join("\n");

  return { subject: `New project inquiry: ${message.company} (${message.name})`.slice(0, 150), html, text: textVersion };
}

async function notify(message, fileUrl) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const { subject, html, text: plain } = emailContent(message, fileUrl);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM || "OWW Website <onboarding@resend.dev>",
      to: [process.env.CONTACT_TO || "owwstudio@gmail.com"],
      reply_to: message.email,
      subject,
      html,
      text: plain,
      attachments: [{ filename: "banner.jpg", content: BANNER, content_type: "image/jpeg", content_id: "banner" }],
    }),
  });
  if (!response.ok) throw new Error(`resend ${response.status}`);
}
