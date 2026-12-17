import { NextResponse } from "next/server";
import { expireReports } from "@/features/reports/server/expire-reports.service";

export async function GET(request: Request) {
  // Validasi rahasia autentikasi tugas cron.
  const authHeader = request.headers.get("authorization");
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    return NextResponse.json(await expireReports());
  } catch (error) {
    console.error("Cron expire-reports error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
