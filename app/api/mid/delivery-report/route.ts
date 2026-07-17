import { NextRequest, NextResponse } from "next/server";
import { getMidDeliveryReport } from "@/lib/smsmkt";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const transactionId = body?.transactionId as string | undefined;

  if (!transactionId) {
    return NextResponse.json({ error: "กรุณาระบุ transaction_id" }, { status: 400 });
  }

  const result = await getMidDeliveryReport(transactionId);

  if (!result.ok) {
    return NextResponse.json({ error: result.summary, raw: result.raw }, { status: 502 });
  }

  return NextResponse.json({ summary: result.summary, raw: result.raw });
}
