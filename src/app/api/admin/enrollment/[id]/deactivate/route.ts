import { endpoint, mutation } from "@/server/http/endpoint";
import { deactivateEnrollmentCode } from "@/features/enrollment-codes/server/enrollment-codes.service";

export const POST = endpoint("admin", async (_request, { id }) => {
  return mutation(deactivateEnrollmentCode(id));
});
