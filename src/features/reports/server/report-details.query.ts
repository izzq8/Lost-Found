import { signPhotos } from "@/server/storage/photos";
import { canViewReportByVisibility } from "./report-visibility";
import "server-only";
import { prisma } from "@/server/database/client";

export async function getLostReport(id: string, user: { id: string }, profile: { role: string }) {
  const report = await prisma.report.findUnique({
    where: { id },
    include: {
      category: true,
      reporter: { select: { id: true, name: true, jabatan: true } },
      images: { select: { url: true } },
      comments: {
        include: {
          author: { select: { name: true, jabatan: true, role: true } },
        },
        orderBy: { createdAt: "asc" },
      },
      foundMatches: {
        where: { status: { in: ["PENDING", "APPROVED", "ITEM_RECEIVED", "COMPLETED"] } },
        include: {
          finder: { select: { id: true, name: true } },
          images: { select: { url: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!report || report.type !== "LOST") return null;
  if (
    !canViewReportByVisibility({
      status: report.status,
      reporterId: report.reporterId,
      viewerId: user.id,
      viewerRole: profile.role,
    })
  ) {
    return null;
  }

  // Aturan Visibilitas Foto
  return signPhotos({ report });
}

export async function getFoundReport(id: string, user: { id: string }, profile: { role: string }) {
  const report = await prisma.report.findUnique({
    where: { id },
    include: {
      category: true,
      reporter: { select: { id: true, name: true, jabatan: true } },
      images: { select: { url: true } },
      comments: {
        include: {
          author: { select: { name: true, jabatan: true, role: true } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!report || report.type !== "FOUND") return null;
  if (
    !canViewReportByVisibility({
      status: report.status,
      reporterId: report.reporterId,
      viewerId: user.id,
      viewerRole: profile.role,
    })
  ) {
    return null;
  }

  // Aturan visibilitas foto. Kueri berikutnya memakai isOwner.
  const isOwner = report.reporterId === user.id;

  // Periksa kelayakan klaim dan klaim milik pengguna secara paralel.
  let userCanClaim = false;

  const [approvedClaim, userClaim] = await Promise.all([
    // Periksa apakah ada klaim untuk laporan ini yang telah disetujui atau diselesaikan.
    (!isOwner && report.status === "VERIFIED")
      ? prisma.claim.findFirst({
          where: { reportId: id, status: { in: ["APPROVED", "COMPLETED"] } },
        })
      : Promise.resolve(null),
    // Periksa klaim pengguna dari semua status untuk penanda dan bagian komentar klaim.
    prisma.claim.findFirst({
      where: { reportId: id, claimantId: user.id },
      select: { id: true, status: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // Aturan Visibilitas Foto
  const isAdmin = profile.role === "ADMIN";
  const canSeeRealPhoto = isOwner || isAdmin || (!!userClaim && ["APPROVED", "COMPLETED"].includes(userClaim.status));
  const hasImages = report.images.length > 0;

  if (!isOwner && report.status === "VERIFIED" && !approvedClaim) {
    const existingClaim = await prisma.claim.findFirst({
      where: { reportId: id, claimantId: user.id, status: { in: ["PENDING", "APPROVED"] } },
    });
    if (!existingClaim) userCanClaim = true;
  }

  // Muat komentar untuk klaim milik pengguna.
  const userClaimWithComments = userClaim ? await prisma.claim.findUnique({
    where: { id: userClaim.id },
    select: {
      id: true,
      comments: {
        include: { author: { select: { name: true, jabatan: true, role: true } } },
        orderBy: { createdAt: "asc" as const },
      },
    },
  }) : null;
  if (!canSeeRealPhoto) report.images = [];
  return signPhotos({ report, isOwner, userCanClaim, userClaim, canSeeRealPhoto, hasImages, userClaimWithComments });
}

export async function getReportDetail(id: string, user: { id: string }, profile: { role: string }) {
  const entry = await prisma.report.findUnique({ where: { id }, select: { type: true } });
  if (!entry) return null;
  const detail = entry.type === "LOST"
    ? await getLostReport(id, user, profile)
    : await getFoundReport(id, user, profile);
  if (!detail) return null;

  // Hanya tampilkan informasi publik. Kontak tamu dan bukti penemu tetap privat.
  const { itemName, type, status, location, date, time, description, category, images, reporter, comments } = detail.report;
  return { id, itemName, type, status, location, date, time, description, category, images, reporter, comments };
}
