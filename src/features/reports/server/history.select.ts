import "server-only";

export const reportSummary = {
  id: true, itemName: true, type: true, status: true, location: true, date: true,
  category: { select: { name: true, imageUrl: true } },
  images: { take: 1, select: { url: true } },
} as const;

export const activity = {
  id: true, reportId: true, status: true, createdAt: true, rejectionReason: true,
  report: { select: reportSummary },
} as const;
