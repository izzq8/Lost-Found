import { auditList } from "@/features/audit-logs/schemas/list.schema";
import { requireAdmin } from "@/server/auth/guard";
import AuditLogClient from "@/features/audit-logs/components/admin/audit-log-client";
import { getAdminAuditLogsList } from "@/features/audit-logs/server/audit-logs.query";

export const metadata = {
  title: "Audit Trail — LostFound SMKFN",
};

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    q?: string;
    action?: string;
  }>;
}) {
  await requireAdmin();
  const parsed = auditList.safeParse(await searchParams);
  const params = parsed.success ? parsed.data : {};
  const result = await getAdminAuditLogsList(params);

  return <AuditLogClient initial={result} />;
}
