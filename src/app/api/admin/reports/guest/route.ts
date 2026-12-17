import { endpoint, mutation } from "@/server/http/endpoint";
import { readForm } from "@/server/storage/forms";
import { createGuestReport } from "@/features/reports/server/guest-reports.service";

export const POST = endpoint("admin", async (request) => {
  const form = await readForm(request);
  return mutation(createGuestReport(form));
}, 201);
