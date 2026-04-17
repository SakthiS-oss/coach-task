import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { verifyAdminToken, ADMIN_COOKIE } from "@/lib/auth";

function escapeCSV(val: any): string {
  if (val === null || val === undefined) return "";
  const str = String(val);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCSV(rows: Record<string, any>[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(","),
    ...rows.map((row) => headers.map((h) => escapeCSV(row[h])).join(",")),
  ];
  return lines.join("\n");
}

export async function GET(req: NextRequest) {
  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  if (!token || !await verifyAdminToken(token)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const type = req.nextUrl.searchParams.get("type") || "tasks";
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);

  let csv = "";
  let filename = "";

  if (type === "tasks") {
    const tasks = await db.collection("tasks").find({}).sort({ createdAt: -1 }).toArray();
    const rows = tasks.map((t) => ({
      "Title":           t.title,
      "Description":     t.description,
      "Assigned To":     t.assignedCoachName,
      "Priority":        t.priority,
      "Status":          t.status,
      "Due Date":        t.dueDate,
      "Due Time":        t.dueTime || "",
      "Recurring":       t.recur?.enabled ? `Every ${t.recur.interval} ${t.recur.unit}` : "No",
      "Comments":        (t.comments || []).length,
      "Progress Notes":  (t.progressNotes || []).length,
      "Files":           (t.files || []).length,
      "Action Items":    (t.actionItems || []).length,
      "Action Items Done": (t.actionItems || []).filter((a: any) => a.done).length,
      "Completed At":    t.completedAt || "",
      "Created At":      t.createdAt,
    }));
    csv = toCSV(rows);
    filename = `tasks-${new Date().toISOString().split("T")[0]}.csv`;

  } else if (type === "questionnaires") {
    const qs = await db.collection("questionnaires").find({}).sort({ submittedAt: -1 }).toArray();
    const rows = qs.map((q) => ({
      "Coach":             q.coachName,
      "School":            q.schoolName,
      "Visit Date":        q.visitDate,
      "Overall Experience":q.overallExperience,
      "What They Learned": q.whatLearned,
      "Highlights":        q.highlights,
      "Challenges":        q.challenges,
      "Student Engagement":q.studentEngagement,
      "Facility Rating":   q.facilityRating,
      "Would Return":      q.wouldReturn,
      "Comments":          q.comments,
      "Submitted At":      q.submittedAt,
    }));
    csv = toCSV(rows);
    filename = `questionnaires-${new Date().toISOString().split("T")[0]}.csv`;

  } else if (type === "analytics") {
    const today = new Date().toISOString().split("T")[0];
    const tasks  = await db.collection("tasks").find({}).toArray();
    const coaches = await db.collection("coaches").find({}).toArray();
    const rows = coaches.map((coach) => {
      const mine    = tasks.filter((t) => t.assignedCoachId === coach._id.toString());
      const done    = mine.filter((t) => t.status === "done");
      const overdue = mine.filter((t) => t.status !== "done" && t.dueDate && t.dueDate < today);
      return {
        "Coach":             coach.name,
        "Total Tasks":       mine.length,
        "Completed":         done.length,
        "In Progress":       mine.filter((t) => t.status === "inprogress").length,
        "To Do":             mine.filter((t) => t.status === "todo").length,
        "Overdue":           overdue.length,
        "Completion Rate %": mine.length ? Math.round((done.length / mine.length) * 100) : 0,
        "Overdue Rate %":    mine.length ? Math.round((overdue.length / mine.length) * 100) : 0,
      };
    });
    csv = toCSV(rows);
    filename = `analytics-${new Date().toISOString().split("T")[0]}.csv`;
  }

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
