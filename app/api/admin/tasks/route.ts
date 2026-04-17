import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { verifyAdminToken, ADMIN_COOKIE } from "@/lib/auth";
import { notifyCoach, emailAssigned } from "@/lib/notifications";

async function checkAdmin(req: NextRequest) {
  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  return token ? verifyAdminToken(token) : false;
}

export async function GET(req: NextRequest) {
  if (!await checkAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  const tasks = await db.collection("tasks").find({}).sort({ createdAt: -1 }).toArray();
  return NextResponse.json(tasks.map((t) => ({ ...t, _id: t._id.toString() })));
}

export async function POST(req: NextRequest) {
  if (!await checkAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { title, description, priority, dueDate, dueTime, assignedCoachId, assignedCoachName, recur } = await req.json();
  if (!title || !assignedCoachId) return NextResponse.json({ error: "Title and coach required" }, { status: 400 });

  const now = new Date().toISOString();
  const task = {
    title, description: description || "", priority: priority || "medium",
    status: "todo", dueDate: dueDate || "", dueTime: dueTime || "",
    assignedCoachId, assignedCoachName, comments: [], progressNotes: [], files: [],
    recur: recur || { enabled: false, interval: 1, unit: "weeks" },
    createdAt: now, updatedAt: now,
  };

  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  const result = await db.collection("tasks").insertOne(task);

  // Send assignment notification
  const coach = await db.collection("coaches").findOne({ _id: (await import("mongodb")).ObjectId.createFromHexString(assignedCoachId) });
  if (coach?.email || coach?.phone) {
    const taskWithId = { ...task, _id: result.insertedId.toString() };
    const due = dueDate ? `${dueDate}${dueTime ? " at " + dueTime : ""}` : "no due date";
    await notifyCoach({
      email: coach.email, phone: coach.phone,
      subject: `New task assigned: ${title}`,
      html: emailAssigned(assignedCoachName, taskWithId),
      sms: `📋 Coach Tasks: New task assigned to you — "${title}". Due: ${due}. Log in to view details.`,
    });
  }

  return NextResponse.json({ success: true, id: result.insertedId.toString() }, { status: 201 });
}
