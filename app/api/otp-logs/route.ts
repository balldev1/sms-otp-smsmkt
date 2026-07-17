import { NextResponse } from "next/server";
import { readOtpLogs } from "@/lib/storage";

export async function GET() {
  const logs = await readOtpLogs();
  return NextResponse.json({ logs });
}
