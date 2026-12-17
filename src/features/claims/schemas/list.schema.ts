import { z } from "zod";
import { list, all } from "@/lib/http/list.schema";

export const claimsList = list.extend({
  status: z.enum([...all, "PENDING", "APPROVED", "REJECTED", "COMPLETED"]).optional(),
});
