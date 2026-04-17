"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface CoachStat { coachId: string; coachName: string; total: number; completed: number; overdue: number; completionRate: number; overdueRate: number; }
interface Analytics {
  overview: { totalTasks: number; totalDone: number; totalOverdue: number; totalInProgress: number; overallCompletionRate: number; };
  coachStats: CoachStat[];
  priorityBreakdown: { high: number; medium: number; low: number; };
  completedOverTime: { date: string; count: number; }[];
}

function MiniBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div style={{ flex: 1, height: 6, background: "rgba(255,255,255,0.07)", borderRadius: 4, overflow: "hidden" }}>
      <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 4, transition: "width 0.6s ease" }} />
    </div>
  );
}

function SparkLine({ data, color }: { data: { date: string; count: number }[]; color: string }) {
  const max = Math.max(...data.map(d => d.count), 1);
  const w = 600; const h = 80; const pad = 8;
  const points = data.map((d, i) => {
    const x = pad + (i / (data.length - 1)) * (w - pad * 2);
    const y = h - pad - ((d.count / max) * (h - pad * 2));
    return `${x},${y}`;
  }).join(" ");

  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height: 80 }} preserveAspectRatio="none">
      <defs>
        <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`${pad},${h} ${points} ${w - pad},${h}`} fill="url(#sg)" />
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export default function AnalyticsPage() {
  const router = useRouter();
  const [data,    setData]    = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/analytics").then(r => {
      if (r.status === 401) { router.push("/admin/login"); return null; }
      return r.json();
    }).then(d => { if (d) setData(d); setLoading(false); });
  }, [router]);

  if (loading) return (
    <div style={{ minHeight: "100dvh", background: "#0F0F1A", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <p style={{ color: "rgba(255,255,255,0.3)", fontFamily: "'Nunito', sans-serif" }}>Loading analytics…</p>
    </div>
  );

  if (!data) return null;

  const { overview, coachStats, priorityBreakdown, completedOverTime } = data;
  const maxPriority = Math.max(priorityBreakdown.high, priorityBreakdown.medium, priorityBreakdown.low, 1);
  const last7 = completedOverTime.slice(-7);
  const last7Total = last7.reduce((s, d) => s + d.count, 0);

  return (
    <div style={{ minHeight: "100dvh", background: "#0F0F1A", fontFamily: "'Nunito Sans', sans-serif" }}>

      {/* Header */}
      <div style={{ background: "#161625", borderBottom: "1px solid rgba(255,255,255,0.06)", padding: "16px 24px", display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={() => router.push("/admin/tasks")} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "8px 14px", color: "rgba(255,255,255,0.6)", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>← Tasks</button>
        <div>
          <h1 style={{ fontFamily: "'Nunito', sans-serif", fontSize: 20, fontWeight: 900, color: "#fff", margin: 0 }}>Analytics</h1>
          <p style={{ fontSize: 12, color: "rgba(255,255,255,0.35)", margin: 0 }}>Team performance overview</p>
        </div>
      </div>

      <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: 20, maxWidth: 1100, margin: "0 auto" }}>

        {/* Overview cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 14 }}>
          {[
            { label: "Total tasks",    value: overview.totalTasks,           color: "#6C63FF" },
            { label: "Completed",      value: overview.totalDone,            color: "#22C55E" },
            { label: "In progress",    value: overview.totalInProgress,      color: "#F59E0B" },
            { label: "Overdue",        value: overview.totalOverdue,         color: "#EF4444" },
            { label: "Completion rate",value: `${overview.overallCompletionRate}%`, color: "#6C63FF" },
          ].map((s) => (
            <div key={s.label} style={{ background: "#161625", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 16, padding: "18px 20px" }}>
              <div style={{ fontFamily: "'Nunito', sans-serif", fontSize: 28, fontWeight: 900, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Completed over time */}
        <div style={{ background: "#161625", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 18, padding: "20px 24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h2 style={{ fontFamily: "'Nunito', sans-serif", fontSize: 16, fontWeight: 800, color: "#fff", margin: 0 }}>Tasks completed over time</h2>
              <p style={{ fontSize: 12, color: "rgba(255,255,255,0.35)", margin: "4px 0 0" }}>Last 30 days</p>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: "'Nunito', sans-serif", fontSize: 24, fontWeight: 900, color: "#22C55E" }}>{last7Total}</div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)" }}>last 7 days</div>
            </div>
          </div>
          <SparkLine data={completedOverTime} color="#22C55E" />
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
            <span style={{ fontSize: 10, color: "rgba(255,255,255,0.2)" }}>{completedOverTime[0]?.date}</span>
            <span style={{ fontSize: 10, color: "rgba(255,255,255,0.2)" }}>{completedOverTime[completedOverTime.length - 1]?.date}</span>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>

          {/* Priority breakdown */}
          <div style={{ background: "#161625", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 18, padding: "20px 24px" }}>
            <h2 style={{ fontFamily: "'Nunito', sans-serif", fontSize: 16, fontWeight: 800, color: "#fff", margin: "0 0 18px" }}>Tasks by priority</h2>
            {[
              { label: "High",   count: priorityBreakdown.high,   color: "#EF4444" },
              { label: "Medium", count: priorityBreakdown.medium, color: "#F59E0B" },
              { label: "Low",    count: priorityBreakdown.low,    color: "#22C55E" },
            ].map((p) => (
              <div key={p.label} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ fontSize: 13, color: "rgba(255,255,255,0.6)" }}>{p.label}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>{p.count}</span>
                </div>
                <MiniBar value={p.count} max={maxPriority} color={p.color} />
              </div>
            ))}
          </div>

          {/* Coach performance */}
          <div style={{ background: "#161625", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 18, padding: "20px 24px" }}>
            <h2 style={{ fontFamily: "'Nunito', sans-serif", fontSize: 16, fontWeight: 800, color: "#fff", margin: "0 0 18px" }}>Coach performance</h2>
            {coachStats.length === 0 && <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 13 }}>No data yet</p>}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {coachStats.sort((a, b) => b.completionRate - a.completionRate).map((c) => (
                <div key={c.coachId} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: "12px 14px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>{c.coachName}</span>
                    <div style={{ display: "flex", gap: 8 }}>
                      <span style={{ fontSize: 11, background: "rgba(34,197,94,0.15)", color: "#86EFAC", borderRadius: 20, padding: "2px 8px" }}>{c.completionRate}% done</span>
                      {c.overdue > 0 && <span style={{ fontSize: 11, background: "rgba(239,68,68,0.15)", color: "#FCA5A5", borderRadius: 20, padding: "2px 8px" }}>{c.overdue} overdue</span>}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <MiniBar value={c.completed} max={c.total} color="#22C55E" />
                    <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", flexShrink: 0 }}>{c.completed}/{c.total}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
