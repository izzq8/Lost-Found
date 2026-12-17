import { endpoint } from "@/server/http/endpoint";
import { createUploadTicket } from "@/server/storage/forms";

export const POST = endpoint("user", createUploadTicket, 201);
