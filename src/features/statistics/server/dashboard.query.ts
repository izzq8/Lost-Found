import { signPhotos } from "@/server/storage/photos";
import "server-only";
import { prisma } from "@/server/database/client";

export async function getAdminDashboard() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const chartStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [
    activeUsers,
    reportsThisMonth,
    claimedThisMonth,
    totalActiveReports,
    pendingReports,
    pendingClaims,
    recentReports,
    recentLogs,
    // Data grafik: jumlah laporan per bulan selama enam bulan terakhir.
    allReportsForChart,
    statusDistribution,
  ] = await Promise.all([
    prisma.profile.count({ where: { status: "ACTIVE" } }),
    prisma.report.count({ where: { createdAt: { gte: startOfMonth } } }),
    prisma.report.count({ where: { status: "CLAIMED", updatedAt: { gte: startOfMonth } } }),
    prisma.report.count({ where: { status: { notIn: ["EXPIRED", "REJECTED"] } } }),
    prisma.report.count({ where: { status: "PENDING" } }),
    prisma.claim.count({ where: { status: "PENDING" } }),
    prisma.report.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        type: true,
        status: true,
        itemName: true,
        createdAt: true,
        reporter: { select: { name: true, jabatan: true } },
      },
    }),
    prisma.auditLog.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        action: true,
        createdAt: true,
        actor: { select: { name: true } },
      },
    }),
    // Ambil laporan enam bulan terakhir untuk grafik.
    prisma.report.findMany({
      where: {
        createdAt: { gte: chartStart },
      },
      select: { type: true, createdAt: true },
    }),
    // Distribusi status
    prisma.report.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
  ]);

  const completionRate = totalActiveReports > 0 ? Math.round((claimedThisMonth / totalActiveReports) * 100) : 0;

  // Persiapan data grafik
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const monthlyData: { month: string; hilang: number; ditemukan: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const monthReports = allReportsForChart.filter(
      (r) => `${r.createdAt.getFullYear()}-${String(r.createdAt.getMonth() + 1).padStart(2, "0")}` === monthKey
    );
    monthlyData.push({
      month: monthNames[d.getMonth()],
      hilang: monthReports.filter((r) => r.type === "LOST").length,
      ditemukan: monthReports.filter((r) => r.type === "FOUND").length,
    });
  }

  const statusData = statusDistribution.map((s) => ({
    name: s.status,
    value: s._count._all,
  }));

  // Tampilan
  return { activeUsers, reportsThisMonth, claimedThisMonth, pendingReports, pendingClaims, recentReports, recentLogs, completionRate, monthlyData, statusData };
}

export async function getUserDashboard(userId: string) {
  const now = new Date();

  // Jalankan kueri secara paralel karena semuanya independen.
  const [
    activeAnnouncement,
    statLost,
    statFound,
    statMyReports,
    recentLost,
    recentFound,
  ] = await Promise.all([
    // 1. Pengumuman aktif terbaru
    prisma.announcement.findFirst({
      where: {
        publishAt: { lte: now },
        OR: [
          { expiredAt: { gt: now } },
          { expiredAt: new Date("2099-12-31") }
        ]
      },
      orderBy: { publishAt: "desc" },
      select: { title: true, content: true },
    }),
    // 2. Statistik
    prisma.report.count({
      where: { type: "LOST", status: { notIn: ["CLAIMED", "EXPIRED", "REJECTED", "RESOLVED"] } }
    }),
    prisma.report.count({
      where: { type: "FOUND", status: { notIn: ["CLAIMED", "EXPIRED", "REJECTED", "RESOLVED"] } }
    }),
    prisma.report.count({
      where: {
        reporterId: userId,
      }
    }),
    // 3. Laporan terbaru
    prisma.report.findMany({
      where: { type: "LOST", status: { in: ["VERIFIED", "AWAITING_PICKUP"] } },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        type: true,
        status: true,
        itemName: true,
        location: true,
        date: true,
        category: { select: { name: true, imageUrl: true } },
        images: { take: 1, orderBy: { createdAt: "asc" }, select: { url: true } },
      },
    }),
    prisma.report.findMany({
      where: { type: "FOUND", status: { in: ["VERIFIED", "AWAITING_PICKUP"] } },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        type: true,
        status: true,
        itemName: true,
        location: true,
        date: true,
        category: { select: { name: true, imageUrl: true } },
      },
    }),
  ]);
  return signPhotos({ activeAnnouncement, statLost, statFound, statMyReports, recentLost, recentFound });
}
