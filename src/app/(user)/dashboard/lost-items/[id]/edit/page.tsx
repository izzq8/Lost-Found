import { getActiveMatch } from "@/features/found-matches/server/active-match.query";
import { getCategoryOptions } from "@/features/categories/server/category-options.query";
import { getReportForEdit } from "@/features/reports/server/report-forms.query";
import { requireAuth } from "@/server/auth/guard";
import { notFound, redirect } from "next/navigation";
import EditReportFormClient from "@/features/reports/components/user/edit-report-form-client";

export const metadata = { title: "Edit Laporan — LostFound SMKFN" };

export default async function EditLostItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireAuth();
  const { id } = await params;

  const report = await getReportForEdit(id);

  if (!report || report.type !== "LOST") return notFound();
  if (report.reporterId !== user.id) return redirect("/dashboard/lost-items");

  // Pengeditan tersedia untuk laporan PENDING dan VERIFIED.
  if (!["PENDING", "VERIFIED"].includes(report.status)) {
    return redirect(`/dashboard/lost-items/${id}`);
  }

  // Tolak pengeditan laporan VERIFIED yang memiliki FoundMatch aktif.
  if (report.status === "VERIFIED") {
    const activeFoundMatch = await getActiveMatch(id);

    if (activeFoundMatch) return redirect(`/dashboard/lost-items/${id}`);
  }

  const categories = await getCategoryOptions();

  const serialized = {
    id: report.id,
    type: report.type as "LOST" | "FOUND",
    status: report.status as string,
    itemName: report.itemName,
    categoryId: report.categoryId,
    description: report.description ?? "",
    location: report.location,
    date: report.date.toISOString().split("T")[0],
    time: report.time ?? "",
    images: report.images.map((img) => ({
      id: img.id,
      url: img.url,
      fileName: img.fileName,
    })),
  };

  return (
    <EditReportFormClient
      report={serialized}
      categories={categories}
      backHref={`/dashboard/lost-items/${id}`}
    />
  );
}
