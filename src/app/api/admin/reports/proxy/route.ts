import { endpoint, mutation } from "@/server/http/endpoint";
import { readForm } from "@/server/storage/forms";
import { createProxyReport } from "@/features/reports/server/proxy-reports.service";

export const POST = endpoint("admin", async (request) => {
  const form = await readForm(request);
  return mutation(createProxyReport(form));
}, 201);
