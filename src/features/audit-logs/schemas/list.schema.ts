import { z } from "zod";
import { list } from "@/lib/http/list.schema";

export const auditList = list.extend({ action: z.string().optional() });
