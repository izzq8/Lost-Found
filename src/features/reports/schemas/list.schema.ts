import { z } from "zod";
import { list, all } from "@/lib/http/list.schema";

export const reportStatus = z.enum([...all, "PENDING", "VERIFIED", "CLAIMED", "AWAITING_PICKUP", "EXPIRED", "RESOLVED", "REJECTED"]);

export const reportsList = list.extend({
  type: z.string().regex(/^(?:(?:LOST|FOUND)(?:,(?:LOST|FOUND))*)?$/).optional(),
  status: reportStatus.optional(),
});

export const publicList = list.extend({
  type: z.enum(["LOST", "FOUND"]),
  status: z.enum(["all", "active", "done"]).optional(),
});
