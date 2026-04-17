import { NextRequest, NextResponse } from "next/server";
import { verifyCoachToken, COACH_COOKIE } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(COACH_COOKIE)?.value;
  if (!token) return NextResponse.json({ coach: null });
  const session = await verifyCoachToken(token);
  return NextResponse.json({ coach: session });
}
