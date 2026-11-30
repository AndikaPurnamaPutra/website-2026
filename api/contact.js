// Contact form → Sanity (docs/implementation/44-contact-inbox.md).
// A Vercel Function: the browser posts the form here, and this writes a
// "message" document with a write token that never reaches the browser.
// The dataset is public, so the document id starts with "inbox.": Sanity
// never shows documents with a dot in their id without a token, only the
// Studio (logged in) sees them.
const PROJECT = "ao8vrenr";
const DATASET = "production";
const API = `https://${PROJECT}.api.sanity.io/v2025-02-19`;
const MAX_FILE = 4 * 1024 * 1024; // a Vercel Function takes up to 4.5 MB in all

const text = (value, max) => String(value ?? "").trim().slice(0, max);
const reply = (status, body) => Response.json(body, { status });

export async function POST(request) {
  const token = process.env.SANITY_WRITE_TOKEN;
  if (!token) return reply(500, { error: "not set up" });

  let form;
  try {
    form = await request.formData();
  } catch {
    return reply(400, { error: "bad form" });
  }
  // Left empty by people; bots fill every field.
  if (text(form.get("website"), 200)) return reply(200, { ok: true });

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

  const auth = { Authorization: `Bearer ${token}` };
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
    message.attachment = { _type: "file", asset: { _type: "reference", _ref: document._id } };
  }

  const save = await fetch(`${API}/data/mutate/${DATASET}`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ mutations: [{ create: { _id: `inbox.${crypto.randomUUID()}`, ...message } }] }),
  });
  if (!save.ok) return reply(502, { error: "save failed" });
  return reply(200, { ok: true });
}
