import { NextRequest, NextResponse } from "next/server";
import { sendOtp } from "@/lib/smsmkt";
import { addOtpLog } from "@/lib/storage";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const projectKey = process.env.SMSMKT_OTP_PROJECT_KEY || "";
  const phone = body?.phone as string | undefined;

  if (!projectKey || !phone) {
    return NextResponse.json(
      { error: "กรุณาระบุเบอร์โทร (และตั้งค่า SMSMKT_OTP_PROJECT_KEY ใน .env.local)" },
      { status: 400 }
    );
  }

  const result = await sendOtp({ projectKey, phone, refCode: body?.refCode });

  if (!result.ok) {
    return NextResponse.json({ error: result.summary, raw: result.raw }, { status: 502 });
  }

  const log = await addOtpLog({
    phone,
    token: result.token,
    refCode: result.refCode,
  });

  return NextResponse.json({
    token: result.token,
    refCode: result.refCode,
    summary: result.summary,
    raw: result.raw,
    log,
  });
}
