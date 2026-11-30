// A message sent from the Contact form (api/contact.js). Read only: the
// website writes it, the team reads it here.
import { defineField, defineType } from "sanity";

const field = (name, title, type = "string", extra = {}) => defineField({ name, title, type, readOnly: true, ...extra });

export const message = defineType({
  name: "message",
  title: "Pesan masuk",
  type: "document",
  readOnly: true,
  orderings: [{ title: "Terbaru", name: "newest", by: [{ field: "sentAt", direction: "desc" }] }],
  fields: [
    field("sentAt", "Dikirim", "datetime"),
    field("name", "Nama"),
    field("company", "Perusahaan"),
    field("email", "Email"),
    field("scope", "Project Scope", "array", { of: [{ type: "string" }] }),
    field("budget", "Budget (USD)"),
    field("type", "Project Type"),
    field("turnaround", "Turnaround"),
    field("deadline", "Deadline"),
    field("message", "Pesan", "text"),
    field("attachment", "Lampiran", "file"),
    // A hash of the sender's IP address, for the limit of messages per hour.
    field("sender", "Pengirim (kode)", "string", { hidden: true }),
  ],
  preview: {
    select: { name: "name", company: "company", sentAt: "sentAt" },
    prepare: ({ name, company, sentAt }) => ({
      title: `${name ?? "-"} · ${company ?? "-"}`,
      subtitle: sentAt ? new Date(sentAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "",
    }),
  },
});
