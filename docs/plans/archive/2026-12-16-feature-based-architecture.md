# Restrukturisasi LostFound SMKFN berdasarkan fitur

**Status** · Implementasi lokal selesai pada 16 Desember 2026. Penerapan dan verifikasi pada layanan aktif dikelola terpisah.

## Keputusan

- Satu proyek Next.js dengan frontend dan backend dikelompokkan menurut fitur di `src/features`. Folder `src/app` memegang rute, layout, status pemuatan, dan endpoint HTTP.
- Data awal dirender server. Pencarian, filter, paginasi dan mutasi bisnis berjalan lewat REST API. Autentikasi mempertahankan Supabase dan Server Actions untuk login, pendaftaran dan pemulihan kata sandi.
- Prisma dan seed tetap di root. Perubahan struktur tidak memerlukan migrasi skema. Folder `public`, `tests`, `scripts` dan konfigurasi juga tetap di root.

## Urutan pengerjaan

1. Perbaiki tipe formulir buat dan edit laporan. Catat daftar URL dan metode HTTP sebelum pemindahan.
2. Pindahkan aplikasi ke `src`, ganti grup rute pengguna menjadi `(user)`, dan gunakan `proxy.ts`. Sesuaikan alias, jalur CSS shadcn, serta tes.
3. Jadikan Klaim Admin contoh pertama. Pisahkan tabel, filter, panel tindakan, hook daftar, klien HTTP, kueri dan layanan.
4. Pisahkan fitur lain, termasuk Found Match dan ekspor. Pecah modul pengelolaan serta kueri admin yang sebelumnya melayani beberapa fitur.
5. Pusatkan layout, profil bersama, klien Supabase, pemrosesan foto, kontrak API, dan pemeriksaan akses. Batasi impor melalui ESLint dan `server-only`.
6. Bersihkan direktori kosong dan periksa keterjangkauan modul dari rute. Bandingkan URL dan metode dengan inventaris awal.

## Kriteria penerimaan

- 38 halaman, 70 kombinasi metode dan URL API, serta satu callback pemulihan kata sandi dipertahankan.
- TypeScript, lint, tes otomatis, build produksi dan pengujian akses anonim lokal lulus.
- Periksa kembali email pemulihan, hak akses bucket yang sudah ada, transaksi bersamaan, Realtime dan unggahan pada proyek Supabase uji sebelum penerapan.

Lihat [struktur serta alur data](../../architecture/README.md) dan [indeks endpoint](../../architecture/api.md).
