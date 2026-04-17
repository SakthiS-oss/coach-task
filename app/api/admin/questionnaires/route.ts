import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { verifyAdminToken, ADMIN_COOKIE } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  if (!token || !await verifyAdminToken(token)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = req.nextUrl;
  const coach  = searchParams.get("coach");
  const school = searchParams.get("school");

  const filter: any = {};
  if (coach)  filter.coachName  = { $regex: new RegExp(coach, "i") };
  if (school) filter.schoolName = { $regex: new RegExp(school, "i") };

  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  const qs = await db.collection("questionnaires").find(filter).sort({ submittedAt: -1 }).toArray();

  return NextResponse.json(qs.map((q) => ({ ...q, _id: q._id.toString() })));
}
