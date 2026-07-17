import { NextRequest, NextResponse } from "next/server";
import { sendInterOtp } from "@/lib/smsmkt";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const projectKey = body?.projectKey as string | undefined;
  const phone = body?.phone as string | undefined;

  if (!projectKey || !phone) {
    return NextResponse.json(
      { error: "กรุณาระบุ project_key และเบอร์โทร" },
      { status: 400 }
    );
  }

  const result = await sendInterOtp({ projectKey, phone, refCode: body?.refCode });

  if (!result.ok) {
    return NextResponse.json({ error: result.summary, raw: result.raw }, { status: 502 });
  }

  return NextResponse.json({
    token: result.token,
    refCode: result.refCode,
    summary: result.summary,
    raw: result.raw,
  });
}
