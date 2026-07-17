import { NextResponse } from "next/server";
import { getCredit } from "@/lib/smsmkt";

export async function GET() {
  const result = await getCredit();

  if (!result.ok) {
    return NextResponse.json(
      { error: result.summary, raw: result.raw },
      { status: 502 }
    );
  }

  return NextResponse.json({
    credit: result.credit,
    summary: result.summary,
    raw: result.raw,
  });
}
