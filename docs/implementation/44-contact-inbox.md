# 44 — Form Contact disimpan ke Sanity (30 Nov 2026)

User memilih Sanity sebagai tempat menyimpan isi form Contact.

## Alur

1. Pengunjung menekan Submit. [contact-form.js](../../src/js/contact-form.js) mengirim form ke `/api/contact`. Tombolnya bertuliskan "Sending..." selama proses kirim. Kalau gagal, muncul pesan error berisi alamat email studio.
2. [api/contact.js](../../api/contact.js) adalah Vercel Function. Function ini:
   - mengecek field wajib;
   - mengunggah lampiran sebagai file asset;
   - membuat dokumen `message` dengan token tulis `SANITY_WRITE_TOKEN`. Token ini hanya disimpan di Vercel, tidak pernah dikirim ke browser.
3. Studio → **Pesan masuk** ([message.js](../../studio/schemaTypes/message.js)). Isinya hanya bisa dibaca, diurutkan dari yang terbaru. Studio juga tidak menyediakan tombol untuk membuat pesan baru.

## Keamanan

- Dataset `production` bersifat publik, jadi ID dokumen pesan diawali `inbox.`. Sanity tidak menampilkan dokumen yang ID-nya mengandung titik tanpa token.
- File lampiran punya URL asset yang sulit ditebak, tetapi tetap bisa dibuka oleh orang yang tahu URL-nya.
- Spam ditahan oleh field jebakan `website` yang disembunyikan. Pengisian dari bot diabaikan secara diam-diam.
- Cloudflare Turnstile belum dipasang; yang ada masih gambar placeholder.

## Batas

Batas ukuran lampiran turun dari 100 MB menjadi **4 MB**, karena Vercel Function hanya menerima maksimal 4,5 MB per kiriman. Teks petunjuk di form ikut diubah. Kalau nanti butuh file besar, file bisa diunggah langsung ke penyimpanan terpisah, misalnya Vercel Blob.

## Setup sekali (user)

1. Di sanity.io/manage → project → API → Tokens, buat token dengan izin **Editor**.
2. Di Vercel → Settings → Environment Variables, tambahkan `SANITY_WRITE_TOKEN` untuk Production dan Preview, lalu redeploy.
3. Deploy Studio (`cd studio && npx sanity deploy`) supaya menu Pesan masuk muncul.
