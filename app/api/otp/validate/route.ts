import { NextRequest, NextResponse } from "next/server";
import { validateOtp } from "@/lib/smsmkt";
import { updateOtpLogByToken } from "@/lib/storage";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const token = body?.token as string | undefined;
  const otpCode = body?.otpCode as string | undefined;

  if (!token || !otpCode) {
    return NextResponse.json(
      { error: "กรุณาระบุ token และ otp_code" },
      { status: 400 }
    );
  }

  const result = await validateOtp({ token, otpCode, refCode: body?.refCode });

  if (!result.ok) {
    return NextResponse.json({ error: result.summary, raw: result.raw }, { status: 502 });
  }

  const log = await updateOtpLogByToken(token, { valid: result.valid });

  return NextResponse.json({
    valid: result.valid,
    summary: result.summary,
    raw: result.raw,
    log,
  });
}
