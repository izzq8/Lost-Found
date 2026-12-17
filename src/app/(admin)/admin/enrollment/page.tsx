import { getEnrollmentCodes } from "@/features/enrollment-codes/server/enrollment-codes.query";
import { requireAdmin } from "@/server/auth/guard";
import { PageHero } from "@/components/shared/page-hero";
import { KeyRound } from "lucide-react";
import EnrollmentClient from "@/features/enrollment-codes/components/admin/enrollment-client";

export const metadata = { title: "Enrollment Code — LostFound SMKFN" };

export default async function AdminEnrollmentPage() {
  await requireAdmin();

  const serialized = await getEnrollmentCodes();

  return (
    <div className="flex flex-col gap-6">
      <PageHero
        icon={KeyRound}
        title="Enrollment Code"
        subtitle="Kelola kode pendaftaran per tipe — Siswa dan Guru memiliki code terpisah"
      />

      <EnrollmentClient codes={serialized} />
    </div>
  );
}
