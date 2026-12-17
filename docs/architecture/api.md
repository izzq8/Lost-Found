# Indeks REST API

Sebanyak 70 kombinasi metode HTTP dan URL tersedia di 57 rute API. Klik URL untuk membuka implementasi. Parameter `:id` berisi UUID. Halaman menggunakan sesi Supabase melalui kuki. Kirim perubahan data dari asal aplikasi yang sama.

## Contoh daftar Klaim Admin

`GET /api/admin/claims?page=1&q=buku&category=Dokumen&status=PENDING`

Respons berhasil memuat `{ success: true, data }`. Data daftar berisi `items`, `filters`, `counts`, `categories` dan `pagination`. Respons gagal memuat `{ success: false, error: { code, message, fields? } }`. Kesalahan umum mencakup 400 untuk masukan, 401 untuk sesi, 403 untuk akses, 404 untuk data yang tidak tersedia, 409 untuk konflik, 413 untuk ukuran dan 500 untuk gangguan server.

Formulir menggunakan `FormData`. Operasi seperti penolakan klaim menggunakan JSON dengan kolom `reason`. Tugas cron memiliki respons tersendiri dan menggunakan `Authorization: Bearer <CRON_SECRET>`. Callback pemulihan kata sandi di luar API mengalihkan browser ke halaman aplikasi.

| Metode | URL | Akses |
| --- | --- | --- |
| DELETE, PATCH | [`/api/admin/announcements/:id`](../../src/app/api/admin/announcements/%5Bid%5D/route.ts) | Admin |
| GET, POST | [`/api/admin/announcements`](../../src/app/api/admin/announcements/route.ts) | Admin |
| GET | [`/api/admin/audit-logs`](../../src/app/api/admin/audit-logs/route.ts) | Admin |
| DELETE, PATCH | [`/api/admin/categories/:id`](../../src/app/api/admin/categories/%5Bid%5D/route.ts) | Admin |
| GET, POST | [`/api/admin/categories`](../../src/app/api/admin/categories/route.ts) | Admin |
| POST | [`/api/admin/claims/:id/approve`](../../src/app/api/admin/claims/%5Bid%5D/approve/route.ts) | Admin |
| POST | [`/api/admin/claims/:id/complete`](../../src/app/api/admin/claims/%5Bid%5D/complete/route.ts) | Admin |
| POST | [`/api/admin/claims/:id/reject`](../../src/app/api/admin/claims/%5Bid%5D/reject/route.ts) | Admin |
| GET | [`/api/admin/claims/:id`](../../src/app/api/admin/claims/%5Bid%5D/route.ts) | Admin |
| GET, POST | [`/api/admin/claims/manual`](../../src/app/api/admin/claims/manual/route.ts) | Admin |
| GET | [`/api/admin/claims`](../../src/app/api/admin/claims/route.ts) | Admin |
| GET | [`/api/admin/dashboard`](../../src/app/api/admin/dashboard/route.ts) | Admin |
| POST | [`/api/admin/enrollment/:id/deactivate`](../../src/app/api/admin/enrollment/%5Bid%5D/deactivate/route.ts) | Admin |
| GET, POST | [`/api/admin/enrollment`](../../src/app/api/admin/enrollment/route.ts) | Admin |
| GET | [`/api/admin/export`](../../src/app/api/admin/export/route.ts) | Admin |
| POST | [`/api/admin/found-matches/:id/approve`](../../src/app/api/admin/found-matches/%5Bid%5D/approve/route.ts) | Admin |
| POST | [`/api/admin/found-matches/:id/complete`](../../src/app/api/admin/found-matches/%5Bid%5D/complete/route.ts) | Admin |
| POST | [`/api/admin/found-matches/:id/receive`](../../src/app/api/admin/found-matches/%5Bid%5D/receive/route.ts) | Admin |
| POST | [`/api/admin/found-matches/:id/reject`](../../src/app/api/admin/found-matches/%5Bid%5D/reject/route.ts) | Admin |
| POST | [`/api/admin/found-matches/:id/revoke`](../../src/app/api/admin/found-matches/%5Bid%5D/revoke/route.ts) | Admin |
| GET | [`/api/admin/found-matches/:id`](../../src/app/api/admin/found-matches/%5Bid%5D/route.ts) | Admin |
| GET | [`/api/admin/found-matches`](../../src/app/api/admin/found-matches/route.ts) | Admin |
| GET | [`/api/admin/navigation`](../../src/app/api/admin/navigation/route.ts) | Admin |
| POST | [`/api/admin/reports/:id/direct-found`](../../src/app/api/admin/reports/%5Bid%5D/direct-found/route.ts) | Admin |
| POST | [`/api/admin/reports/:id/reject`](../../src/app/api/admin/reports/%5Bid%5D/reject/route.ts) | Admin |
| DELETE, GET | [`/api/admin/reports/:id`](../../src/app/api/admin/reports/%5Bid%5D/route.ts) | Admin |
| POST | [`/api/admin/reports/:id/verify`](../../src/app/api/admin/reports/%5Bid%5D/verify/route.ts) | Admin |
| POST | [`/api/admin/reports/guest`](../../src/app/api/admin/reports/guest/route.ts) | Admin |
| POST | [`/api/admin/reports/proxy`](../../src/app/api/admin/reports/proxy/route.ts) | Admin |
| GET | [`/api/admin/reports`](../../src/app/api/admin/reports/route.ts) | Admin |
| POST | [`/api/admin/users/:id/activate`](../../src/app/api/admin/users/%5Bid%5D/activate/route.ts) | Admin |
| POST | [`/api/admin/users/:id/deactivate`](../../src/app/api/admin/users/%5Bid%5D/deactivate/route.ts) | Admin |
| DELETE | [`/api/admin/users/:id`](../../src/app/api/admin/users/%5Bid%5D/route.ts) | Admin |
| GET, POST | [`/api/admin/users`](../../src/app/api/admin/users/route.ts) | Admin |
| GET | [`/api/admin/users/search`](../../src/app/api/admin/users/search/route.ts) | Admin |
| DELETE | [`/api/claims/:id`](../../src/app/api/claims/%5Bid%5D/route.ts) | Akun aktif |
| GET, POST | [`/api/claims`](../../src/app/api/claims/route.ts) | Akun aktif |
| DELETE | [`/api/comments/:id`](../../src/app/api/comments/%5Bid%5D/route.ts) | Akun aktif |
| POST | [`/api/comments`](../../src/app/api/comments/route.ts) | Akun aktif |
| GET | [`/api/cron/expire-reports`](../../src/app/api/cron/expire-reports/route.ts) | Token cron |
| GET | [`/api/dashboard`](../../src/app/api/dashboard/route.ts) | Akun aktif |
| POST | [`/api/found-matches/:id/approve`](../../src/app/api/found-matches/%5Bid%5D/approve/route.ts) | Akun aktif |
| POST | [`/api/found-matches/:id/reject`](../../src/app/api/found-matches/%5Bid%5D/reject/route.ts) | Akun aktif |
| GET, POST | [`/api/found-matches`](../../src/app/api/found-matches/route.ts) | Akun aktif |
| GET | [`/api/navigation`](../../src/app/api/navigation/route.ts) | Akun aktif |
| PATCH | [`/api/notifications/:id/read`](../../src/app/api/notifications/%5Bid%5D/read/route.ts) | Akun aktif |
| PATCH | [`/api/notifications/read-all`](../../src/app/api/notifications/read-all/route.ts) | Akun aktif |
| GET | [`/api/notifications`](../../src/app/api/notifications/route.ts) | Akun aktif |
| PATCH | [`/api/profile/password`](../../src/app/api/profile/password/route.ts) | Akun aktif |
| GET | [`/api/profile`](../../src/app/api/profile/route.ts) | Akun aktif |
| POST | [`/api/reports/:id/resolve`](../../src/app/api/reports/%5Bid%5D/resolve/route.ts) | Akun aktif |
| DELETE, GET, PATCH | [`/api/reports/:id`](../../src/app/api/reports/%5Bid%5D/route.ts) | Akun aktif |
| GET | [`/api/reports/mine`](../../src/app/api/reports/mine/route.ts) | Akun aktif |
| GET | [`/api/reports/options`](../../src/app/api/reports/options/route.ts) | Akun aktif |
| GET, POST | [`/api/reports`](../../src/app/api/reports/route.ts) | Akun aktif |
| POST | [`/api/uploads/documentation`](../../src/app/api/uploads/documentation/route.ts) | Admin |
| POST | [`/api/uploads`](../../src/app/api/uploads/route.ts) | Akun aktif |
