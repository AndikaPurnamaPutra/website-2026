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
- Pesan sudah dicek tidak terbaca dari luar. Dengan token, jumlah pesan terhitung 1. Tanpa token, hasilnya 0.
- Penahan spam:
  - **Field jebakan:** field `website` disembunyikan, jadi hanya bot yang mengisinya.
  - **Terlalu cepat:** form yang dikirim kurang dari 3 detik setelah halaman dibuka (field `started`) dianggap bot.
  - Untuk dua kasus di atas, bot tetap menerima jawaban "berhasil", tapi pesannya tidak disimpan.
  - **Batas per pengirim:** maksimal 5 pesan per jam. Pengirim dikenali dari hash alamat IP, bukan dari alamat IP-nya. Pesan keenam ditolak dengan keterangan "coba lagi nanti".
  - **Lonjakan pesan:** kalau dalam satu jam sudah masuk 20 pesan, email tidak dikirim lagi. Pesannya tetap tersimpan di Studio.
- Cloudflare Turnstile belum dipasang; yang ada masih gambar placeholder.

## Email (Resend)

Setelah pesan tersimpan, studio menerima email berisi isi form dan link ke file lampiran. Tombol Reply di email langsung tertuju ke pengirim form. Kalau email gagal terkirim, pesannya tetap tersimpan di Studio.

Template email: [emailContent](../../api/contact.js), hitam putih seperti situs.
- Paling atas ada banner ([src/assets/email/banner.png](../../src/assets/email/banner.png)). Banner dikirim di dalam email sebagai JPEG 30 KB (`cid:banner`, [api/_email-banner.js](../../api/_email-banner.js)), jadi tetap tampil walaupun belum ada domain. Kalau banner diganti, buat ulang file itu dengan perintah yang tertulis di dalamnya.
- Isi email: judul dan waktu (WIB), tabel isi form, kotak pesan, tombol "Reply to …", tombol lampiran, lalu catatan Studio.
- Email juga punya versi teks biasa.

Variabel di Vercel:
- `RESEND_API_KEY` (wajib)
- `CONTACT_TO`, default owwstudio@gmail.com
- `CONTACT_FROM`, default `onboarding@resend.dev`

Selama situs belum punya domain sendiri, Resend hanya bisa mengirim email ke alamat pemilik akun Resend. Setelah domain diverifikasi di Resend, isi `CONTACT_FROM` dengan alamat dari domain tersebut.

## Batas

Batas ukuran lampiran turun dari 100 MB menjadi **4 MB**, karena Vercel Function hanya menerima maksimal 4,5 MB per kiriman. Teks petunjuk di form ikut diubah. Kalau nanti butuh file besar, file bisa diunggah langsung ke penyimpanan terpisah, misalnya Vercel Blob.

## Setup sekali (user)

1. Di sanity.io/manage → project → API → Tokens, buat token dengan izin **Editor**.
2. Di Vercel → Settings → Environment Variables, tambahkan `SANITY_WRITE_TOKEN` untuk Production dan Preview, lalu redeploy.
3. Daftar di resend.com dengan owwstudio@gmail.com, buat API key, lalu tambahkan `RESEND_API_KEY` di Vercel.
4. Deploy Studio (`cd studio && npx sanity deploy`) supaya menu Pesan masuk muncul.
