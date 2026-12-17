import assert from "node:assert/strict";
import test from "node:test";
import Module, { createRequire } from "node:module";

// Ganti hanya dependensi eksternal di proses pengujian ini.
const load = createRequire(__filename);
function replaceModule(name: string, exports: object) {
  const key = load.resolve(name);
  load.cache[key] = Object.assign(new Module(key), { loaded: true, exports });
}

const origin = "https://uji.invalid";
const id = "2b47e841-f654-4143-9955-7ff468c06cdc";
process.env.NEXT_PUBLIC_SUPABASE_URL = origin;
const prisma: Record<string, unknown> = {};
const photoStorage: {
  upload: (path: string) => Promise<{
    data: { path: string } | null;
    error: { message: string } | null;
  }>;
  remove: (paths: string[]) => Promise<{ error: null }>;
} = {
  upload: async () => ({ data: null, error: { message: "Bucket not found" } }),
  remove: async () => ({ error: null }),
};
replaceModule("server-only", {});
replaceModule("../../src/server/database/client.ts", { prisma });
replaceModule("../../src/lib/supabase/server.ts", {
  createServerSupabaseClient: async () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }),
});
replaceModule("../../src/lib/supabase/admin.ts", {
  supabaseAdmin: { storage: { from: () => ({
    ...photoStorage,
    getPublicUrl: (path: string) => ({ data: { publicUrl: origin + "/storage/v1/object/public/report-images/" + path } }),
    createSignedUrls: async (paths: string[]) => ({
      data: paths.map(path => ({ path, signedUrl: origin + "/signed/" + path })),
    }),
  }) } },
});

const { withSession } = load("../../src/server/auth/guard.ts");
const { GET: listClaims } = load("../../src/app/api/admin/claims/route.ts");
const { POST: approve } = load("../../src/app/api/admin/claims/[id]/approve/route.ts");
const { GET: reportDetail } = load("../../src/app/api/reports/[id]/route.ts");
const { POST: comment } = load("../../src/app/api/comments/route.ts");
const { validateImage, readForm } = load("../../src/server/storage/forms.ts");
const session = (role: string, userId = "viewer") => ({
  user: { id: userId }, profile: { id: userId, role, name: "Uji" },
});
const admin = session("ADMIN");
const user = session("USER");
const staticContext = { params: undefined };
const dynamicContext = { params: Promise.resolve({ id }) };
const post = (source = origin) => new Request(origin, { method: "POST", headers: { origin: source } });

test("Laporan gagal disimpan jika sebagian foto gagal terunggah", async () => {
  const { POST } = load("../../src/app/api/reports/route.ts");
  const originalUpload = photoStorage.upload;
  const originalRemove = photoStorage.remove;
  let attempts = 0;
  let wroteReport = false;
  let uploadedPath = "";
  const removed: string[] = [];
  prisma.$transaction = async () => { wroteReport = true; return { id }; };
  photoStorage.upload = async path => {
    if (++attempts === 1) {
      uploadedPath = path;
      return { data: { path }, error: null };
    }
    return { data: null, error: { message: "Bucket not found" } };
  };
  photoStorage.remove = async paths => {
    removed.push(...paths);
    return { error: null };
  };

  try {
    const body = new FormData();
    body.set("type", "FOUND");
    body.set("itemName", "Buku");
    body.set("categoryId", id);
    body.set("location", "Kelas");
    body.set("date", "2026-01-01");
    const jpeg = Uint8Array.of(0xff, 0xd8, 0xff);
    body.append("images", new File([jpeg], "satu.jpg", { type: "image/jpeg" }));
    body.append("images", new File([jpeg], "dua.jpg", { type: "image/jpeg" }));
    const request = new Request(origin + "/api/reports", {
      method: "POST", headers: { origin }, body,
    });
    const response = await withSession(user, () => POST(request, staticContext));
    assert.equal(response.status, 503);
    assert.equal(wroteReport, false);
    assert.deepEqual(removed, [uploadedPath]);
  } finally {
    photoStorage.upload = originalUpload;
    photoStorage.remove = originalRemove;
  }
});

test("Laporan baru mengirim notifikasi ke admin aktif di transaksi yang sama", async () => {
  const { POST } = load("../../src/app/api/reports/route.ts");
  const messages: object[] = [];
  prisma.$transaction = (run: (tx: object) => Promise<unknown>) => run({
    report: { count: () => 0, create: () => ({ id }) },
    auditLog: { create: () => {} },
    profile: {
      findMany: ({ where }: { where: unknown }) => {
        assert.deepEqual(where, { role: "ADMIN", status: "ACTIVE", id: { not: user.user.id } });
        return [{ id: "admin-1" }, { id: "admin-2" }];
      },
    },
    notification: { createMany: ({ data }: { data: object[] }) => messages.push(...data) },
  });
  const body = new FormData();
  body.set("type", "LOST");
  body.set("itemName", "Buku");
  body.set("categoryId", id);
  body.set("location", "Kelas");
  body.set("date", "2026-01-01");
  const request = new Request(origin + "/api/reports", {
    method: "POST", headers: { origin }, body,
  });
  const response = await withSession(user, () => POST(request, staticContext));
  assert.equal(response.status, 201);
  assert.deepEqual(messages, ["admin-1", "admin-2"].map(userId => ({
    userId,
    type: "REPORT_SUBMITTED",
    message: 'Laporan barang hilang baru untuk "Buku" menunggu verifikasi.',
    data: { reportId: id },
  })));
});

test("Verifikasi barang ditemukan memerlukan foto penerimaan", async () => {
  const { POST } = load("../../src/app/api/admin/reports/[id]/verify/route.ts");
  prisma.report = { findUnique: () => ({ id, type: "FOUND", status: "PENDING" }) };
  let changed = false;
  prisma.$transaction = async () => { changed = true; };
  const request = new Request(origin + "/api/admin/reports/" + id + "/verify", {
    method: "POST", headers: { origin, "content-type": "application/json" }, body: "{}",
  });
  const response = await withSession(admin, () => POST(request, dynamicContext));
  assert.equal(response.status, 400);
  assert.equal(changed, false);
});

test("Foto penerimaan yang berhasil diunggah disimpan saat verifikasi FOUND", async () => {
  const { POST: upload } = load("../../src/app/api/uploads/documentation/route.ts");
  const { POST: verify } = load("../../src/app/api/admin/reports/[id]/verify/route.ts");
  const originalUpload = photoStorage.upload;
  const receipt = () => {
    const body = new FormData();
    body.set("storagePath", "received/" + id);
    body.set("file", new File([Uint8Array.of(0xff, 0xd8, 0xff)], "foto.jpg", { type: "image/jpeg" }));
    return new Request(origin + "/api/uploads/documentation", {
      method: "POST", headers: { origin }, body,
    });
  };
  const unavailable = await withSession(admin, () => upload(receipt(), staticContext));
  assert.equal(unavailable.status, 503);

  let storedObject = "";
  photoStorage.upload = async path => {
    storedObject = path;
    return { data: { path }, error: null };
  };
  try {
    const photo = await withSession(admin, () => upload(receipt(), staticContext));
    assert.equal(photo.status, 201);
    const { data: { url } } = await photo.json();
    assert.match(storedObject, new RegExp("^received/" + id + "/"));

    prisma.report = { findUnique: () => ({ id, type: "FOUND", status: "PENDING" }) };
    let storedReceipt = false;
    prisma.$transaction = (run: (tx: object) => Promise<void>) => run({
      report: { update: () => {} },
      reportImage: {
        create: ({ data }: { data: unknown }) => {
          assert.deepEqual(data, { reportId: id, url, fileName: storedObject });
          storedReceipt = true;
        },
      },
      notification: { create: () => {} },
      auditLog: { create: () => {} },
    });
    const request = new Request(origin + "/api/admin/reports/" + id + "/verify", {
      method: "POST", headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({ receivedPhotoUrl: url }),
    });
    const response = await withSession(admin, () => verify(request, dynamicContext));
    assert.equal(response.status, 200);
    assert.equal(storedReceipt, true);
  } finally {
    photoStorage.upload = originalUpload;
  }
});

test("Kategori baru dapat disimpan tanpa gambar", async () => {
  const { POST } = load("../../src/app/api/admin/categories/route.ts");
  prisma.category = { findUnique: () => null };
  let auditAction: string | undefined;
  prisma.$transaction = (run: (tx: object) => Promise<void>) => run({
    category: {
      create: ({ data }: { data: { name: string; imageUrl: string } }) => {
        assert.deepEqual(data, { name: "Aksesori", imageUrl: "" });
        return { id };
      },
    },
    auditLog: {
      create: ({ data }: { data: { action: string } }) => { auditAction = data.action; },
    },
  });
  const body = new FormData();
  body.set("name", " Aksesori ");
  const request = new Request(origin + "/api/admin/categories", {
    method: "POST", headers: { origin }, body,
  });
  const response = await withSession(admin, () => POST(request, staticContext));
  assert.equal(response.status, 201);
  assert.equal((await response.json()).success, true);
  assert.equal(auditAction, "CATEGORY_CREATED");
});

test("Daftar klaim menolak pengguna anonim, pengguna biasa dan filter tidak valid", async () => {
  const req = new Request(origin + "/api/admin/claims?status=UNKNOWN");
  assert.equal((await listClaims(req, staticContext)).status, 401);
  assert.equal((await withSession(user, () => listClaims(req, staticContext))).status, 403);
  const invalid = await withSession(admin, () => listClaims(req, staticContext));
  assert.equal(invalid.status, 400);
  assert.ok((await invalid.json()).error.fields.status);
});

test("Filter, hitungan dan paginasi klaim mengikuti kontrak SSR", async () => {
  prisma.category = { findMany: () => [{ name: "Buku" }] };
  prisma.claim = {
    count: () => 30,
    findMany: ({ skip, take }: { skip: number, take: number }) => {
      assert.deepEqual([skip, take], [25, 25]);
      return [];
    },
  };
  const req = new Request(origin + "/api/admin/claims?status=PENDING&category=Buku&q=tes&page=2");
  const response = await withSession(admin, () => listClaims(req, staticContext));
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control"), /no-store/);
  const { data } = await response.json();
  assert.deepEqual(data.filters, { q: "tes", categories: ["Buku"], status: "PENDING" });
  assert.equal(data.counts.Semua, 30);
  assert.equal(data.pagination.page, 2);
});

test("Persetujuan menolak asal lain, ID tidak valid dan perubahan bersamaan", async () => {
  const call = (request: Request, params = dynamicContext) => withSession(admin, () => approve(request, params));
  assert.equal((await call(post("https://lain.invalid"))).status, 403);
  assert.equal((await call(post(), { params: Promise.resolve({ id: "abc" }) })).status, 400);
  prisma.claim = { findUnique: () => null };
  assert.equal((await call(post())).status, 404);
  prisma.claim = { findUnique: () => ({ reportId: id }) };
  prisma.$transaction = async () => { throw Object.assign(new Error("konflik"), { code: "P2034" }); };
  const result = await call(post());
  assert.equal(result.status, 409);
  assert.equal((await result.json()).error.code, "CONFLICT");
});

test("Persetujuan hanya mengubah PENDING dan mencatat audit serta notifikasi dalam transaksi", async () => {
  const events: string[] = [];
  prisma.claim = { findUnique: () => ({ reportId: id, report: { itemName: "Buku" } }) };
  prisma.$transaction = (run: (tx: object) => Promise<void>, options: object) => {
    assert.deepEqual(options, { isolationLevel: "Serializable" });
    return run({
      claim: {
        findFirst: () => null, findMany: () => [],
        update: ({ where }: { where: object }) => {
          assert.deepEqual(where, { id, status: "PENDING", report: { status: "VERIFIED" } });
          events.push("klaim");
        },
        updateMany: () => events.push("lainnya"),
      },
      notification: { create: () => events.push("notifikasi") },
      auditLog: { create: () => events.push("audit") },
    });
  };
  assert.equal((await withSession(admin, () => approve(post(), dynamicContext))).status, 200);
  assert.deepEqual(events, ["klaim", "lainnya", "notifikasi", "audit"]);
});

test("Detail menyaring kontak, bukti penemu dan foto sebelum dikirim", async () => {
  for (const [type, status, viewer, visible] of [
    ["LOST", "", user, true],
    ["FOUND", "PENDING", user, false],
    ["FOUND", "REJECTED", user, false],
    ["FOUND", "APPROVED", user, true],
    ["FOUND", "COMPLETED", user, true],
    ["FOUND", "", admin, true],
    ["FOUND", "", session("USER", "owner"), true],
  ] as const) {
    prisma.report = { findUnique: () => ({
      type, status: "VERIFIED", reporterId: "owner", guestPhone: "rahasia", foundMatches: ["rahasia"],
      images: [{ url: origin + "/storage/v1/object/public/report-images/u/a.jpg" }],
    }) };
    prisma.claim = { findFirst: () => status ? { status, id } : null, findUnique: () => null };
    const response = await withSession(viewer, () => reportDetail(new Request(origin), dynamicContext));
    const { data } = await response.json();
    assert.deepEqual(data.images, visible ? [{ url: origin + "/signed/u/a.jpg" }] : []);
    assert.doesNotMatch(JSON.stringify(data), /rahasia|object\/public/);
  }
  prisma.report = { findUnique: () => ({ type: "LOST", status: "PENDING", reporterId: "owner" }) };
  assert.equal((await withSession(user, () => reportDetail(new Request(origin), dynamicContext))).status, 404);
});

test("Komentar klaim orang lain ditolak", async () => {
  prisma.claim = { findUnique: () => ({ claimantId: "other" }) };
  const body = new FormData();
  body.set("claimId", id);
  body.set("content", "Tes");
  const req = new Request(origin, { method: "POST", headers: { origin }, body });
  assert.equal((await withSession(user, () => comment(req, staticContext))).status, 404);
});

test("Unggahan menolak isi palsu, ukuran berlebih dan referensi akun lain", async () => {
  const file = new File(["teks"], "foto.jpg", { type: "image/jpeg" });
  await assert.rejects(validateImage(file), { status: 400 });
  await assert.rejects(validateImage(file, 1), { status: 413 });
  const body = new FormData();
  body.set("upload:images", "other/" + id);
  await assert.rejects(withSession(user, () => readForm(new Request(origin, { method: "POST", body }))), { status: 403 });
});

test("Daftar umum hanya menampilkan foto asli untuk LOST", async () => {
  const { GET } = load("../../src/app/api/reports/route.ts");
  prisma.category = { findMany: () => [] };
  for (const type of ["LOST", "FOUND"]) {
    prisma.report = {
      count: () => 1,
      findMany: () => [{
        id, type, date: new Date(), category: { name: "Buku" },
        images: [{ url: origin + "/storage/v1/object/public/report-images/u/b.jpg" }],
      }],
    };
    const req = new Request(origin + "/api/reports?type=" + type);
    const res = await withSession(user, () => GET(req, staticContext));
    assert.equal(res.status, 200);
    const { data } = await res.json();
    assert.equal(data.items[0].reportImageUrl, type === "LOST" ? origin + "/signed/u/b.jpg" : undefined);
  }
});

test("Notifikasi hanya diperbarui untuk akun di sesi", async () => {
  const { PATCH } = load("../../src/app/api/notifications/[id]/read/route.ts");
  for (const count of [0, 1]) {
    prisma.notification = {
      updateMany: ({ where }: { where: object }) => {
        assert.deepEqual(where, { id, userId: user.user.id });
        return { count };
      },
    };
    const req = new Request(origin, { method: "PATCH", headers: { origin } });
    const response = await withSession(user, () => PATCH(req, dynamicContext));
    assert.equal(response.status, count === 0 ? 404 : 200);
  }
});

test("Ekspor admin memakai URL foto sementara", async () => {
  const { GET } = load("../../src/app/api/admin/export/route.ts");
  const date = new Date();
  prisma.report = {
    findMany: () => [{
      id, category: { name: "Buku" }, date, createdAt: date, updatedAt: date,
      reporter: { name: "Siswa" }, claims: [], foundMatches: [{
        handoverPhotoUrl: origin + "/storage/v1/object/public/report-images/handover/u/b.jpg",
      }],
    }],
  };
  const req = new Request(origin + "/api/admin/export?dateFrom=2026-12-10&dateTo=2026-12-17&type=all&status=all");
  assert.equal((await withSession(user, () => GET(req, staticContext))).status, 403);
  const result = await withSession(admin, () => GET(req, staticContext));
  assert.equal(result.status, 200);
  const { data } = await result.json();
  assert.equal(data[0].handoverPhotoUrl, origin + "/signed/handover/u/b.jpg");
});

test("Audit log admin memproses filter aksi pada rute statis", async () => {
  const { GET } = load("../../src/app/api/admin/audit-logs/route.ts");
  prisma.auditLog = {
    count: () => 0,
    findMany: ({ where }: { where: unknown }) => {
      assert.deepEqual(where, { action: { in: ["CATEGORY_DELETED"] } });
      return [];
    },
    groupBy: () => [],
  };
  const req = new Request(origin + "/api/admin/audit-logs?action=CATEGORY_DELETED");
  const result = await withSession(admin, () => GET(req, staticContext));
  assert.equal(result.status, 200);
  const { data } = await result.json();
  assert.deepEqual(data.filters.actions, ["CATEGORY_DELETED"]);
});

test("Daftar notifikasi memakai ID akun dari sesi dan batas dari query", async () => {
  const { GET } = load("../../src/app/api/notifications/route.ts");
  prisma.notification = {
    findMany: ({ where, take }: { where: unknown; take: number }) => {
      assert.deepEqual(where, { userId: user.user.id });
      assert.equal(take, 8);
      return [];
    },
  };
  const req = new Request(origin + "/api/notifications?limit=8");
  const result = await withSession(user, () => GET(req, staticContext));
  assert.equal(result.status, 200);
  assert.deepEqual((await result.json()).data, []);
});

test("Hitungan lonceng bisa mengambil jumlah terbaru dari sesi tanpa memuat daftar", async () => {
  const { GET } = load("../../src/app/api/notifications/route.ts");
  let unreadCount = 0;
  prisma.notification = {
    count: ({ where }: { where: unknown }) => {
      assert.deepEqual(where, { userId: user.user.id, isRead: false });
      return unreadCount;
    },
  };
  const request = () => new Request(origin + "/api/notifications?view=unread-count&userId=lain");
  const unauthenticated = await GET(request(), staticContext);
  assert.equal(unauthenticated.status, 401);

  const readBadge = async () => {
    const response = await withSession(user, () => GET(request(), staticContext));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    return (await response.json()).data;
  };
  assert.deepEqual(await readBadge(), { unreadCount: 0 });
  unreadCount = 2;
  assert.deepEqual(await readBadge(), { unreadCount: 2 });
});

test("Badge admin mengambil hitungan terbaru sesuai status dan sesi admin", async () => {
  const { GET } = load("../../src/app/api/admin/navigation/route.ts");
  const adminSession = { ...admin, profile: { ...admin.profile, jabatan: "FRONT_OFFICE" } };
  let pendingReports = 0;
  let unread = 1;
  prisma.notification = { count: ({ where }: { where: unknown }) => {
    assert.deepEqual(where, { userId: admin.user.id, isRead: false });
    return unread;
  } };
  const pending = (count: () => number) => ({ count: ({ where }: { where: unknown }) => {
    assert.deepEqual(where, { status: "PENDING" });
    return count();
  } });
  prisma.report = pending(() => pendingReports);
  prisma.claim = pending(() => 2);
  prisma.foundMatch = pending(() => 3);
  const request = () => new Request(origin + "/api/admin/navigation?userId=lain");
  assert.equal((await GET(request(), staticContext)).status, 401);
  assert.equal((await withSession(user, () => GET(request(), staticContext))).status, 403);
  const read = async () => {
    const response = await withSession(adminSession, () => GET(request(), staticContext));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    const { currentUser, ...counts } = (await response.json()).data;
    assert.equal(currentUser.id, admin.user.id);
    return counts;
  };
  assert.deepEqual(await read(), {
    unreadCount: 1, pendingReportsCount: 0, pendingClaimsCount: 2, pendingFoundMatchCount: 3,
  });
  pendingReports = 1;
  unread = 0;
  assert.deepEqual(await read(), {
    unreadCount: 0, pendingReportsCount: 1, pendingClaimsCount: 2, pendingFoundMatchCount: 3,
  });
});

test("Admin dapat membuat kode pendaftaran dari rute POST statis", async () => {
  const { POST } = load("../../src/app/api/admin/enrollment/route.ts");
  const events: string[] = [];
  prisma.$transaction = (run: (tx: object) => Promise<void>) => run({
    enrollmentCode: {
      updateMany: () => events.push("nonaktifkan kode lama"),
      create: ({ data }: { data: { createdBy: string; type: string } }) => {
        assert.equal(data.createdBy, admin.user.id);
        assert.equal(data.type, "SISWA");
        events.push("buat kode");
      },
    },
    auditLog: { create: () => events.push("audit") },
  });
  const req = new Request(origin + "/api/admin/enrollment", {
    method: "POST", headers: { origin, "content-type": "application/json" },
    body: JSON.stringify({ type: "SISWA" }),
  });
  const result = await withSession(admin, () => POST(req, staticContext));
  assert.equal(result.status, 201);
  assert.match((await result.json()).data.code, /^FWD-SISWA-[A-Z2-9]{4}$/);
  assert.deepEqual(events, ["nonaktifkan kode lama", "buat kode", "audit"]);
});

test("Tugas kedaluwarsa mengirim pengingat satu kali dan mencatat laporan yang berubah", async () => {
  const { expireReports } = load("../../src/features/reports/server/expire-reports.service.ts");
  const expired = { id, reporterId: "owner", itemName: "Buku" };
  const deliveries: string[] = [];
  let audits = 0;
  prisma.$transaction = (run: (tx: object) => Promise<void>) => run({
    report: {
      updateManyAndReturn: () => [expired],
      findMany: () => [{ ...expired, id: "lama" }, { ...expired, id: "baru" }],
    },
    auditLog: { create: () => { audits++; } },
    notification: {
      findMany: () => [{ data: { reportId: "lama" } }],
      createMany: ({ data }: { data: { data: { reportId: string } }[] }) => {
        deliveries.push(...data.map(row => row.data.reportId));
      },
    },
  });
  const result = await expireReports();
  assert.deepEqual([result.expired, result.nearExpire, audits], [1, 1, 1]);
  assert.deepEqual(deliveries, [id, "baru"]);
});
