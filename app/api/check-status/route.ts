import { NextRequest, NextResponse } from "next/server";
import { getDeliveryReport } from "@/lib/smsmkt";
import { readLogs, updateLog } from "@/lib/storage";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const id = body?.id as string | undefined;

  if (!id) {
    return NextResponse.json({ error: "กรุณาระบุ id ของ log" }, { status: 400 });
  }

  const logs = await readLogs();
  const log = logs.find((l) => l.id === id);

  if (!log) {
    return NextResponse.json({ error: "ไม่พบ log นี้" }, { status: 404 });
  }

  if (!log.transactionId) {
    return NextResponse.json(
      { error: "log นี้ไม่มี transaction_id ให้เช็คสถานะ" },
      { status: 400 }
    );
  }

  const report = await getDeliveryReport(log.transactionId);

  const updated = await updateLog(id, {
    status: report.status ?? log.status,
    responseSummary: report.summary,
  });

  if (!report.ok) {
    return NextResponse.json(
      { error: report.summary, raw: report.raw, log: updated },
      { status: 502 }
    );
  }

  return NextResponse.json({ summary: report.summary, raw: report.raw, log: updated });
}
