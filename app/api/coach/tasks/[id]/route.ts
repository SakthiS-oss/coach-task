import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { verifyCoachToken, COACH_COOKIE } from "@/lib/auth";
import { sendEmail, emailTaskCompleted } from "@/lib/notifications";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "sakthi.sadayappan1@gmail.com";

async function getSession(req: NextRequest) {
  const token = req.cookies.get(COACH_COOKIE)?.value;
  return token ? verifyCoachToken(token) : null;
}

// PATCH — update status
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { status } = await req.json();
  const now = new Date().toISOString();
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);

  const update: any = { status, updatedAt: now };
  if (status === "done") update.completedAt = now;

  await db.collection("tasks").updateOne(
    { _id: new ObjectId(params.id), assignedCoachId: session.coachId },
    { $set: update }
  );

  // Notify admin when task completed
  if (status === "done") {
    const task = await db.collection("tasks").findOne({ _id: new ObjectId(params.id) });
    if (task) {
      try {
        await sendEmail(ADMIN_EMAIL, `✅ Task completed: ${task.title}`, emailTaskCompleted(session.coachName, task.title, now));
      } catch (e) { console.error("Admin notify failed:", e); }
    }
  }

  return NextResponse.json({ success: true });
}

// POST — add comment
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { text } = await req.json();
  if (!text?.trim()) return NextResponse.json({ error: "Comment required" }, { status: 400 });

  const comment = { author: session.coachName, role: "coach", text: text.trim(), createdAt: new Date().toISOString() };
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  await db.collection("tasks").updateOne(
    { _id: new ObjectId(params.id), assignedCoachId: session.coachId },
    { $push: { comments: comment } as any, $set: { updatedAt: new Date().toISOString() } }
  );
  return NextResponse.json({ success: true });
}
