import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { verifyCoachToken, COACH_COOKIE } from "@/lib/auth";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const token = req.cookies.get(COACH_COOKIE)?.value;
  const session = token ? await verifyCoachToken(token) : null;
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { text } = await req.json();
  if (!text?.trim()) return NextResponse.json({ error: "Note text required" }, { status: 400 });

  const note = { author: session.coachName, text: text.trim(), createdAt: new Date().toISOString() };
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  await db.collection("tasks").updateOne(
    { _id: new ObjectId(params.id), assignedCoachId: session.coachId },
    { $push: { progressNotes: note } as any, $set: { updatedAt: new Date().toISOString() } }
  );
  return NextResponse.json({ success: true });
}
