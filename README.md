# LostFound SMKFN

Aplikasi pelaporan barang hilang dan ditemukan di SMK Forward Nusantara. Satu proyek Next.js melayani halaman pengguna, panel admin, dan REST API. Prisma mengakses PostgreSQL di Supabase.

## Mulai membaca kode

| Saya ingin melihat | Buka |
| --- | --- |
| Halaman dan URL | [src/app](src/app) |
| Tampilan Klaim Admin | [Komponen klaim](src/features/claims/components/admin) |
| Panggilan API dari browser | [Klien klaim](src/features/claims/client) |
| Endpoint daftar klaim | [GET /api/admin/claims](src/app/api/admin/claims/route.ts) |
| Kueri, aturan, dan transaksi klaim | [Backend klaim](src/features/claims/server) |
| Pemeriksaan sesi dan peran | [Penjaga akses](src/server/auth/guard.ts) |
| Struktur tabel | [Skema Prisma](prisma/schema.prisma) |

Lihat [panduan arsitektur](docs/architecture/README.md), [daftar endpoint](docs/architecture/api.md), serta [rencana dan arsip](docs/plans/README.md).

## Menjalankan secara lokal

1. Gunakan Node.js 22.13+ atau 24 dan npm. Salin `.env.example` menjadi `.env` bila belum ada. Isi koneksi PostgreSQL, URL Supabase, kunci anon dan service role, alamat aplikasi serta rahasia cron. Simpan service role hanya di server.
2. Jalankan `npm ci` untuk memasang dependensi dan menghasilkan Prisma Client.
3. Gunakan database pengembangan yang sudah sesuai dengan `prisma/schema.prisma`. Untuk proyek Supabase baru yang kosong, siapkan skema dengan `npm run db:push` dan bucket dengan `npx tsx scripts/setup-storage.ts`. Perintah ini mengubah proyek tujuan. Restrukturisasi folder tidak memerlukan migrasi database.
4. Jalankan `npm run dev` dan buka [localhost:3000](http://localhost:3000).

Selama pengujian lokal memakai LostAndFound produksi, isi `.env` dengan konfigurasi proyek tersebut. Hapus nilai Supabase lama dari `.env.local` atau perbarui nilainya karena Next.js membaca file itu lebih dulu. Mulai ulang server dev setelah mengubah env. Perubahan melalui aplikasi lokal akan tersimpan di database produksi. Seed demo dan skrip reset hanya untuk Supabase pengembangan.

## Deploy ke Vercel

Gunakan URI **Transaction pooler** pada port `6543` untuk `DATABASE_URL` di Vercel. Salin URI dari panel Connect Supabase. Untuk `DIRECT_URL`, gunakan koneksi Direct atau Session pooler pada port `5432` saat menjalankan migrasi dan seed.

Tambahkan `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `NEXT_PUBLIC_APP_URL` dan `CRON_SECRET` ke lingkungan **Production** di Vercel. Gunakan URL serta kunci dari proyek Supabase yang sama, lalu lakukan deploy ulang. Set `NEXT_PUBLIC_APP_URL` ke domain aplikasi dan izinkan `/auth/reset-password/callback` pada daftar Redirect URLs Supabase.

Jalankan migrasi yang belum diterapkan dan siapkan bucket pada proyek yang benar sebelum menggunakan unggahan. `DIRECT_URL` dipakai untuk perintah Prisma seperti migrasi dan seed. Variabel seed hanya diperlukan saat menyiapkan akun. Simpan file env berisi kredensial di luar Git. Untuk pengembangan, gunakan konfigurasi Supabase development agar data production terpisah.

## Memeriksa perubahan

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:smoke
```

Tes API menggunakan pengganti lokal untuk Prisma dan Supabase. Tes produksi membuka server lokal sementara, memeriksa halaman serta API tanpa sesi, lalu menghentikan server. Gunakan lingkungan uji terpisah untuk memeriksa login, unggahan, pengiriman email dan pembaruan Realtime dengan akun sebenarnya.
