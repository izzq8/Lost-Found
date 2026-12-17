# Arsitektur aplikasi

## Menelusuri satu fitur

Contoh ini menggunakan [Klaim Admin](../../src/features/claims). Mulai dari [halaman daftar](../../src/app/%28admin%29/admin/claims/page.tsx) untuk mengetahui siapa yang boleh membukanya dan data apa yang dimuat pertama kali.

```mermaid
flowchart LR
  A["Halaman server"] --> B["Periksa sesi admin"]
  B --> Q["Kueri daftar klaim"]
  Q --> P["Prisma"]
  P --> D[("PostgreSQL")]
  Q -->|Data awal| T["Tabel dan filter"]
  T -->|Cari, filter, ganti halaman| H["Hook SWR"]
  H --> G["GET /api/admin/claims"]
  G -->|Validasi sesi dan filter| Q
  T -->|Buka detail| C["Panel tindakan"]
  C --> F["Klien API klaim"]
  F --> M["POST /api/admin/claims/:id/approve"]
  M -->|Periksa admin dan asal permintaan| S["Layanan klaim"]
  S -->|Status, audit, notifikasi| P
```

- Saat pertama dibuka, halaman server memanggil [kueri klaim](../../src/features/claims/server/admin-claims.query.ts) langsung. Data awal tersedia sebelum JavaScript browser berjalan.
- Saat filter berubah, [hook daftar](../../src/features/claims/hooks/use-admin-claims.ts) menggunakan URL sebagai kunci SWR. [Endpoint](../../src/app/api/admin/claims/route.ts) menggunakan skema dan kueri yang sama dengan halaman. Perubahan tabel klaim melalui Realtime memicu pembacaan ulang.
- Saat admin menyetujui klaim, [klien](../../src/features/claims/client/admin-claims.api.ts) mengirim POST. [Layanan](../../src/features/claims/server/admin-claims.service.ts) memeriksa status, memperbarui klaim, membuat notifikasi dan mencatat audit dalam transaksi.

## Memilih lokasi berkas

| Lokasi di bawah `src/` | Isi |
| --- | --- |
| `app/(auth)`, `app/(user)`, `app/(admin)` | Halaman, layout, metadata, pengalihan dan data awal. Nama grup tidak mengubah URL. |
| `app/api` | Pintu HTTP. Periksa sesi, parameter dan masukan sebelum memanggil fitur. |
| `features/<fitur>/components` | Tampilan fitur. Gunakan subfolder `admin` dan `user` jika peran memerlukan tampilan berbeda. |
| `features/<fitur>/client` dan `hooks` | Pemanggilan API dan perilaku interaktif. |
| `features/<fitur>/server` | Berkas `*.query.ts` untuk pembacaan, `*.service.ts` untuk perubahan data, `*.action.ts` untuk autentikasi. |
| `features/<fitur>/schemas`, `types.ts` | Validasi dan tipe milik fitur. Tambahkan sesuai kebutuhan. |
| `components/ui`, `components/layouts`, `components/shared` | Elemen dasar, kerangka halaman dan komponen yang dipakai beberapa fitur. |
| `server` | Sesi, Prisma, HTTP, penyimpanan dan data navigasi lintas fitur. |
| `lib/supabase`, `lib/http`, `lib/utils` | Klien Supabase sesuai lingkungan, transport HTTP dan utilitas. |
| `hooks`, `types`, `constants` | Bagian bersama yang tidak dimiliki satu fitur. |
| `proxy.ts` | Penyegaran kuki dan pengalihan awal. Setiap operasi terlindungi tetap memeriksa profil di server. |

Alias `@/` menunjuk ke `src/`. Impor langsung dari berkas fitur agar dependensi browser dan server tetap terpisah. ESLint membatasi impor runtime ke backend dari komponen, hook, serta klien HTTP. Modul backend memakai `server-only`. Impor tipe dan Server Actions khusus autentikasi diperbolehkan.

## Peta fitur

- **Akun** mencakup `auth`, `password-reset`, `users` dan `enrollment-codes`. Login, pendaftaran dan pemulihan kata sandi mempertahankan alur Supabase. Callback tetap di `/auth/reset-password/callback`.
- **Barang** mencakup `reports`, `categories`, `claims` dan `found-matches`. Klaim digunakan ketika pemilik mengenali barang temuan. Found Match mencatat penemu yang merespons laporan kehilangan.
- **Komunikasi** mencakup `comments`, `notifications` dan `announcements`.
- **Pemantauan** mencakup `statistics`, `audit-logs` dan `exports`. Tugas kedaluwarsa berada di fitur laporan.

## Foto dan akses

Daftar pengguna memuat laporan berstatus VERIFIED, AWAITING_PICKUP, dan CLAIMED. Laporan pribadi dan akses admin diperiksa terpisah. Foto LOST terlihat oleh pengguna yang berhak membuka laporan. Daftar umum FOUND menggunakan ikon kategori. Foto asli pada detail FOUND hanya diberikan kepada pelapor, admin, atau pengklaim berstatus APPROVED maupun COMPLETED. Komentar klaim hanya untuk pengklaim terkait dan admin.

Browser meminta tiket unggah untuk bucket privat `upload-staging`. Server memvalidasi kepemilikan referensi, jumlah, ukuran, MIME dan penanda format gambar sebelum penyimpanan akhir. Jika penerbitan tiket gagal dengan status 500, klien dapat mengirim berkas berjumlah maksimal 4 MiB langsung melalui formulir. Atur pembersihan unggahan yang ditinggalkan sebelum formulir dikirim.

URL lama di database menjadi referensi objek. Server membuat URL bertanda tangan selama 15 menit untuk foto terlindungi, termasuk tautan dokumentasi pada hasil ekspor. Muat ulang halaman atau ekspor untuk memperoleh tautan baru.

Untuk instalasi lama, pastikan `report-images`, `claim-images`, dan `found-match-images` berstatus privat setelah dukungan URL bertanda tangan terpasang. Skrip penyiapan mempertahankan pengaturan bucket lama dan melaporkan perbedaan. URL publik lama masih dapat dibuka selama bucket tetap publik. Ikon kategori dan pengumuman tetap publik.

## Pengujian sebelum penerapan

Di lingkungan uji, gunakan dua akun pengguna dan satu admin. Verifikasi login, reset kata sandi, unggah foto dan perbedaan akses LOST serta FOUND. Ajukan klaim dari dua akun, setujui satu dan periksa penolakan klaim lain, notifikasi, audit, dan penyegaran daftar pada tab kedua. Periksa alur penyerahan dan pengambilan Found Match, ekspor serta pembacaan notifikasi. Hindari menjalankan seed atau cron pada data produksi saat menguji.
