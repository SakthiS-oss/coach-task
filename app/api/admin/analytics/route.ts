import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { verifyAdminToken, ADMIN_COOKIE } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  if (!token || !await verifyAdminToken(token)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);

  const [tasks, coaches] = await Promise.all([
    db.collection("tasks").find({}).toArray(),
    db.collection("coaches").find({}).toArray(),
  ]);

  const today = new Date().toISOString().split("T")[0];

  // Per-coach stats
  const coachStats = coaches.map((coach) => {
    const mine    = tasks.filter((t) => t.assignedCoachId === coach._id.toString());
    const done    = mine.filter((t) => t.status === "done");
    const overdue = mine.filter((t) => t.status !== "done" && t.dueDate && t.dueDate < today);
    return {
      coachId:        coach._id.toString(),
      coachName:      coach.name,
      total:          mine.length,
      completed:      done.length,
      overdue:        overdue.length,
      completionRate: mine.length ? Math.round((done.length / mine.length) * 100) : 0,
      overdueRate:    mine.length ? Math.round((overdue.length / mine.length) * 100) : 0,
    };
  }).filter((c) => c.total > 0);

  // Priority breakdown
  const priorityBreakdown = {
    high:   tasks.filter((t) => t.priority === "high").length,
    medium: tasks.filter((t) => t.priority === "medium").length,
    low:    tasks.filter((t) => t.priority === "low").length,
  };

  // Completed over time (last 30 days)
  const completedOverTime: Record<string, number> = {};
  const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
  for (let i = 0; i < 30; i++) {
    const d = new Date(thirtyDaysAgo); d.setDate(d.getDate() + i);
    completedOverTime[d.toISOString().split("T")[0]] = 0;
  }
  for (const t of tasks.filter((t) => t.completedAt)) {
    const day = t.completedAt.split("T")[0];
    if (completedOverTime[day] !== undefined) completedOverTime[day]++;
  }

  // Overall stats
  const totalTasks    = tasks.length;
  const totalDone     = tasks.filter((t) => t.status === "done").length;
  const totalOverdue  = tasks.filter((t) => t.status !== "done" && t.dueDate && t.dueDate < today).length;
  const totalInProgress = tasks.filter((t) => t.status === "inprogress").length;

  return NextResponse.json({
    overview: { totalTasks, totalDone, totalOverdue, totalInProgress, overallCompletionRate: totalTasks ? Math.round((totalDone / totalTasks) * 100) : 0 },
    coachStats,
    priorityBreakdown,
    completedOverTime: Object.entries(completedOverTime).map(([date, count]) => ({ date, count })),
  });
}
