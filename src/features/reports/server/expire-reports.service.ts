import "server-only";
import { prisma } from "@/server/database/client";
import { REPORT_EXPIRY_DAYS, REPORT_PRE_EXPIRY_WARNING_DAYS, NOTIFICATION_TYPES, AUDIT_ACTIONS } from "@/constants";

export async function expireReports() {
  return prisma.$transaction(async tx => {
    const now = new Date();
    const expiryThreshold = new Date(now);
    expiryThreshold.setDate(expiryThreshold.getDate() - REPORT_EXPIRY_DAYS);

    const warningThreshold = new Date(now);
    warningThreshold.setDate(warningThreshold.getDate() - (REPORT_EXPIRY_DAYS - REPORT_PRE_EXPIRY_WARNING_DAYS));

    // 1. Tandai laporan yang telah berstatus VERIFIED lebih dari 30 hari sebagai kedaluwarsa
    // Kecualikan laporan dengan FoundMatch aktif berstatus PENDING atau APPROVED.
    const expiredReports = await tx.report.updateManyAndReturn({
      select: { id: true, itemName: true, reporterId: true },
      where: {
        status: "VERIFIED",
        verifiedAt: { lte: expiryThreshold },
        foundMatches: {
          none: {
            status: { in: ["PENDING", "APPROVED"] },
          },
        },
      },
      data: {
        status: "EXPIRED",
        expiredAt: now,
      },
    });

    // 2. Catat log audit untuk laporan yang kedaluwarsa
    if (expiredReports.length > 0) {
      await tx.auditLog.create({
        data: {
          action: AUDIT_ACTIONS.REPORT_EXPIRED,
          actorId: null,
          targetType: "Report",
          detail: `Sistem mengexpire ${expiredReports.length} laporan yang sudah ${REPORT_EXPIRY_DAYS} hari berstatus Verified.`,
        },
      });

      // Buat notifikasi untuk laporan yang kedaluwarsa.
      await tx.notification.createMany({
        data: expiredReports.map(r => ({
          userId: r.reporterId,
          type: NOTIFICATION_TYPES.REPORT_EXPIRED,
          message: "Laporan Anda untuk " + r.itemName + " telah kedaluwarsa setelah " + REPORT_EXPIRY_DAYS + " hari.",
          data: { reportId: r.id },
        })),
      });
    }

    // 3. Kirim pengingat pada hari ke-25, lima hari sebelum kedaluwarsa
    const nearExpireReports = await tx.report.findMany({
      where: {
        status: "VERIFIED",
        verifiedAt: {
          lte: warningThreshold,
          gt: expiryThreshold,
        },
      },
      select: { id: true, itemName: true, reporterId: true },
    });

    // Periksa notifikasi yang sudah ada agar pengingat hanya dikirim sekali.
    const reminders = await tx.notification.findMany({
      where: {
        type: NOTIFICATION_TYPES.REPORT_NEAR_EXPIRY,
        userId: { in: nearExpireReports.map(report => report.reporterId) },
      },
      select: { data: true },
    });
    const warned = new Set(reminders.map(row => (row.data as { reportId?: string } | null)?.reportId));
    const pending = nearExpireReports.filter(report => !warned.has(report.id));
    if (pending.length) {
      await tx.notification.createMany({
        data: pending.map(report => ({
          userId: report.reporterId,
          type: NOTIFICATION_TYPES.REPORT_NEAR_EXPIRY,
          message: "Laporan Anda untuk '" + report.itemName + "' akan kedaluwarsa dalam " + REPORT_PRE_EXPIRY_WARNING_DAYS + " hari.",
          data: { reportId: report.id },
        })),
      });
    }

    return {
      success: true,
      expired: expiredReports.length,
      nearExpire: pending.length,
      timestamp: now.toISOString(),
    };
  }, { isolationLevel: "Serializable" });
}
