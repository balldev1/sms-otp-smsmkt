import { NextRequest, NextResponse } from "next/server";
import { sendMidFile } from "@/lib/smsmkt";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const fileDataBase64 = body?.fileDataBase64 as string | undefined;
  const fileName = body?.fileName as string | undefined;
  const senderName = body?.senderName as string | undefined;

  if (!fileDataBase64 || !fileName || !senderName) {
    return NextResponse.json(
      { error: "กรุณาระบุไฟล์, ชื่อไฟล์ และ sender name" },
      { status: 400 }
    );
  }

  const result = await sendMidFile({
    fileDataBase64,
    fileName,
    senderName,
    schedule: body?.schedule,
    expire: body?.expire,
    campaignName: body?.campaignName,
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
