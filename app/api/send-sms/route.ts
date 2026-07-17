import { NextRequest, NextResponse } from "next/server";
import { sendSmsViaSmsmkt } from "@/lib/smsmkt";
import { addLog } from "@/lib/storage";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const phone = body?.phone as string | undefined;
  const message = body?.message as string | undefined;
  const sender = process.env.SMSMKT_SENDER_NAME || "";
  const sendDate = body?.sendDate as string | undefined;
  const url = body?.url as string | undefined;
  const expire = body?.expire as string | undefined;
  const campaignName = body?.campaignName as string | undefined;
  const projectId = body?.projectId as string | undefined;

  if (!phone || !message) {
    return NextResponse.json(
      { error: "กรุณาระบุเบอร์โทรและข้อความ" },
      { status: 400 }
    );
  }

  const result = await sendSmsViaSmsmkt({
    phone,
    message,
    sender,
    sendDate,
    url,
    expire,
    campaignName,
    projectId,
  });

  const log = await addLog({
    phone,
    message,
    sender,
    transactionId: result.transactionId,
    status: result.ok ? "PROCESSING" : "FAILED",
    responseSummary: result.summary,
    latencyMs: result.latencyMs,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.summary, raw: result.raw, log },
      { status: 502 }
    );
  }

  return NextResponse.json({ summary: result.summary, raw: result.raw, log });
}
