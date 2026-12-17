import { getNewReportOptions } from "@/features/reports/server/report-forms.query";
import { requireAuth } from "@/server/auth/guard";
import ReportFormClient from "@/features/reports/components/user/report-form-client";

export const metadata = {
  title: "Lapor Barang Hilang — LostFound SMKFN",
  description: "Form untuk melaporkan barang yang hilang di lingkungan SMK Forward Nusantara",
};

export default async function ReportLostPage() {
  const { user } = await requireAuth();

  const { categories, dailyCount } = await getNewReportOptions(user.id);

  return (
    <div className="py-2">
      <ReportFormClient
        type="LOST"
        categories={categories}
        dailyReportCount={dailyCount}
      />
    </div>
  );
}
