import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { notifyCoach, sendEmail, emailDueToday, emailOverdue, emailTaskOverdueAdmin } from "@/lib/notifications";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "sakthi.sadayappan1@gmail.com";

export async function POST(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);

  const todayStr     = new Date().toISOString().split("T")[0];
  const yesterday    = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split("T")[0];

  const tasks = await db.collection("tasks").find({ status: { $ne: "done" } }).toArray();
  const dueToday = tasks.filter((t) => t.dueDate === todayStr);
  const overdue  = tasks.filter((t) => t.dueDate && t.dueDate <= yesterdayStr);

  // Group by coach for coach notifications
  const grouped: Record<string, { coachId: string; dueToday: any[]; overdue: any[] }> = {};
  for (const t of [...dueToday, ...overdue]) {
    if (!grouped[t.assignedCoachId]) grouped[t.assignedCoachId] = { coachId: t.assignedCoachId, dueToday: [], overdue: [] };
    if (dueToday.includes(t)) grouped[t.assignedCoachId].dueToday.push(t);
    if (overdue.includes(t))  grouped[t.assignedCoachId].overdue.push(t);
  }

  const results: any[] = [];

  // Notify coaches
  for (const [, group] of Object.entries(grouped)) {
    const { ObjectId } = await import("mongodb");
    const coach = await db.collection("coaches").findOne({ _id: new ObjectId(group.coachId) });
    if (!coach?.email && !coach?.phone) continue;
    if (group.dueToday.length > 0) {
      const r = await notifyCoach({ email: coach.email, phone: coach.phone, subject: `📋 ${group.dueToday.length} task${group.dueToday.length > 1 ? "s" : ""} due today`, html: emailDueToday(coach.name, group.dueToday), sms: `📋 Coach Tasks: ${group.dueToday.length} task${group.dueToday.length > 1 ? "s" : ""} due today: ${group.dueToday.map((t: any) => t.title).join(", ")}` });
      results.push({ coach: coach.name, type: "due-today", results: r });
    }
    if (group.overdue.length > 0) {
      const r = await notifyCoach({ email: coach.email, phone: coach.phone, subject: `⚠️ ${group.overdue.length} overdue task${group.overdue.length > 1 ? "s" : ""}`, html: emailOverdue(coach.name, group.overdue), sms: `⚠️ Coach Tasks: ${group.overdue.length} overdue task${group.overdue.length > 1 ? "s" : ""}: ${group.overdue.map((t: any) => t.title).join(", ")}` });
      results.push({ coach: coach.name, type: "overdue", results: r });
    }
  }

  // Notify admin about all overdue tasks
  if (overdue.length > 0) {
    try {
      await sendEmail(ADMIN_EMAIL, `⚠️ ${overdue.length} overdue task${overdue.length > 1 ? "s" : ""} — Coach Tasks`, emailTaskOverdueAdmin(overdue));
      results.push({ type: "admin-overdue", count: overdue.length });
    } catch (e: any) { results.push({ type: "admin-overdue-failed", error: e.message }); }
  }

  // Handle recurring tasks — create next occurrence for completed recurring tasks
  const completedRecurring = await db.collection("tasks").find({ status: "done", "recur.enabled": true }).toArray();
  for (const t of completedRecurring) {
    if (!t.dueDate) continue;
    const lastDue = new Date(t.dueDate);
    const next    = new Date(lastDue);
    if (t.recur.unit === "days")   next.setDate(next.getDate() + t.recur.interval);
    if (t.recur.unit === "weeks")  next.setDate(next.getDate() + t.recur.interval * 7);
    if (t.recur.unit === "months") next.setMonth(next.getMonth() + t.recur.interval);

    // Only create if next occurrence hasn't been created yet
    const exists = await db.collection("tasks").findOne({ templateId: t._id.toString(), dueDate: next.toISOString().split("T")[0] });
    if (!exists) {
      const now = new Date().toISOString();
      await db.collection("tasks").insertOne({
        title: t.title, description: t.description, priority: t.priority,
        status: "todo", dueDate: next.toISOString().split("T")[0], dueTime: t.dueTime || "",
        assignedCoachId: t.assignedCoachId, assignedCoachName: t.assignedCoachName,
        comments: [], progressNotes: [], files: [], recur: t.recur,
        templateId: t._id.toString(), createdAt: now, updatedAt: now,
      });
      results.push({ type: "recurring-created", title: t.title, nextDue: next.toISOString().split("T")[0] });
    }
  }

  return NextResponse.json({ success: true, processed: results.length, details: results });
}

export async function GET(req: NextRequest) {
  return POST(new Request(req.url, { method: "POST", headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } }) as any);
}
