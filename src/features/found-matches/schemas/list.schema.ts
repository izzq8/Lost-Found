import { z } from "zod";
import { list, all } from "@/lib/http/list.schema";

export const matchesList = list.extend({
  status: z.enum([...all, "PENDING", "APPROVED", "REJECTED", "ITEM_RECEIVED", "COMPLETED"]).optional(),
});
