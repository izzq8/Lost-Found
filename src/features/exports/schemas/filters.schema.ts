import { z } from "zod";
import { all } from "@/lib/http/list.schema";
import { reportStatus } from "@/features/reports/schemas/list.schema";

export const exportFilters = z.object({
  type: z.enum([...all, "LOST", "FOUND"]).optional(),
  status: reportStatus.optional(),
  dateFrom: z.union([z.literal(""), z.iso.date()]).optional(),
  dateTo: z.union([z.literal(""), z.iso.date()]).optional(),
});
