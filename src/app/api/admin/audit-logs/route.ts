import { getAdminAuditLogsList } from "@/features/audit-logs/server/audit-logs.query";
import { auditList } from "@/features/audit-logs/schemas/list.schema";
import { endpoint, query } from "@/server/http/endpoint";

export const GET = endpoint("admin", async request => {
  return getAdminAuditLogsList(auditList.parse(query(request)));
});
