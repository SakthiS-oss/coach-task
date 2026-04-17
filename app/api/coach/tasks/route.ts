import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { verifyCoachToken, COACH_COOKIE } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(COACH_COOKIE)?.value;
  const session = token ? await verifyCoachToken(token) : null;
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  const tasks = await db.collection("tasks").find({ assignedCoachId: session.coachId }).sort({ createdAt: -1 }).toArray();
  return NextResponse.json(tasks.map((t) => ({ ...t, _id: t._id.toString() })));
}
