import { NextRequest, NextResponse } from "next/server";
import { sendInterSms } from "@/lib/smsmkt";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const phone = body?.phone as string | undefined;
  const message = body?.message as string | undefined;
  const sender = body?.sender as string | undefined;

  if (!phone || !message || !sender) {
    return NextResponse.json(
      { error: "กรุณาระบุเบอร์, ข้อความ และ sender" },
      { status: 400 }
    );
  }

  const result = await sendInterSms({
    phone,
    message,
    sender,
    sendDate: body?.sendDate,
    url: body?.url,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.summary, raw: result.raw }, { status: 502 });
  }

  return NextResponse.json({
    transactionId: result.transactionId,
    summary: result.summary,
    raw: result.raw,
  });
}
