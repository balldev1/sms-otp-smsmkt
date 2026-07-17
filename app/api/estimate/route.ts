import { NextResponse } from "next/server";
import { getEstimate } from "@/lib/smsmkt";

export async function GET() {
  const result = await getEstimate();

  if (!result.ok) {
    return NextResponse.json({ error: result.summary, raw: result.raw }, { status: 502 });
  }

  return NextResponse.json({
    credit: result.credit,
    estimated: result.estimated,
    summary: result.summary,
    raw: result.raw,
  });
}
