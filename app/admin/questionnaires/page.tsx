"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminQuestionnairesPage() {
  const router = useRouter();
  const [qs,         setQs]         = useState<any[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [expanded,   setExpanded]   = useState<string | null>(null);
  const [filterCoach, setFilterCoach] = useState("");
  const [filterSchool,setFilterSchool]= useState("");

  const load = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterCoach)  params.set("coach",  filterCoach);
    if (filterSchool) params.set("school", filterSchool);
    const res = await fetch(`/api/admin/questionnaires?${params}`);
    if (res.status === 401) { router.push("/admin/login"); return; }
    setQs(await res.json());
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const stars = (n: number) => n ? "★".repeat(n) + "☆".repeat(5 - n) : "—";

  return (
    <div style={{ minHeight: "100dvh", background: "#0F0F1A", fontFamily: "'Nunito Sans', sans-serif" }}>
      <div style={{ background: "#161625", borderBottom: "1px solid rgba(255,255,255,0.06)", padding: "16px 24px", display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={() => router.push("/admin/tasks")} style={ghostBtn}>← Tasks</button>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontFamily: "'Nunito', sans-serif", fontSize: 20, fontWeight: 900, color: "#fff", margin: 0 }}>School Questionnaires</h1>
          <p style={{ fontSize: 12, color: "rgba(255,255,255,0.35)", margin: 0 }}>{qs.length} submissions</p>
        </div>
        <a href="/api/admin/export?type=questionnaires" download style={{ ...purpleBtn, textDecoration: "none", display: "inline-block" }}>⬇ Export CSV</a>
      </div>

      <div style={{ padding: "20px 24px", maxWidth: 900, margin: "0 auto" }}>
        {/* Filters */}
        <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" }}>
          <input value={filterCoach} onChange={(e) => setFilterCoach(e.target.value)} placeholder="Filter by coach…" style={inp} />
          <input value={filterSchool} onChange={(e) => setFilterSchool(e.target.value)} placeholder="Filter by school…" style={inp} />
          <button onClick={load} style={purpleBtn}>Search</button>
          <button onClick={() => { setFilterCoach(""); setFilterSchool(""); }} style={ghostBtn}>Clear</button>
        </div>

        {loading && <p style={{ color: "rgba(255,255,255,0.3)", textAlign: "center", marginTop: 40 }}>Loading…</p>}
        {!loading && qs.length === 0 && <p style={{ color: "rgba(255,255,255,0.3)", textAlign: "center", marginTop: 40 }}>No questionnaires found</p>}

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {qs.map((q) => {
            const open = expanded === q._id;
            return (
              <div key={q._id} style={{ background: "#161625", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 16, overflow: "hidden" }}>
                <div onClick={() => setExpanded(open ? null : q._id)} style={{ padding: "16px 20px", display: "flex", alignItems: "center", gap: 14, cursor: "pointer" }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontWeight: 700, fontSize: 15, color: "#fff" }}>{q.schoolName}</span>
                      <span style={{ fontSize: 12, color: "rgba(255,255,255,0.35)" }}>by {q.coachName}</span>
                    </div>
                    <div style={{ fontSize: 12, color: "rgba(255,255,255,0.35)", marginTop: 3 }}>
                      {q.visitDate} · <span style={{ color: "#FFE66D" }}>{stars(q.overallExperience)}</span>
                    </div>
                  </div>
                  <span style={{ fontSize: 11, color: q.wouldReturn === "yes" ? "#86EFAC" : q.wouldReturn === "no" ? "#FCA5A5" : "#FCD34D", background: q.wouldReturn === "yes" ? "rgba(34,197,94,0.1)" : q.wouldReturn === "no" ? "rgba(239,68,68,0.1)" : "rgba(245,158,11,0.1)", borderRadius: 20, padding: "3px 10px", fontWeight: 700 }}>
                    {q.wouldReturn === "yes" ? "Would return" : q.wouldReturn === "no" ? "Would not return" : "Maybe"}
                  </span>
                  <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 18 }}>{open ? "▾" : "▸"}</span>
                </div>

                {open && (
                  <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", padding: "16px 20px", display: "flex", flexDirection: "column", gap: 14 }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                      {[
                        { label: "Overall",            val: stars(q.overallExperience) },
                        { label: "Student engagement", val: q.studentEngagement ? stars(q.studentEngagement) : "—" },
                        { label: "Facility rating",    val: q.facilityRating ? stars(q.facilityRating) : "—" },
                      ].map(({ label, val }) => (
                        <div key={label} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 10, padding: "10px 12px" }}>
                          <p style={{ margin: "0 0 4px", fontSize: 11, color: "rgba(255,255,255,0.35)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</p>
                          <p style={{ margin: 0, fontSize: 15, color: "#FFE66D" }}>{val}</p>
                        </div>
                      ))}
                    </div>
                    {[
                      { label: "What they learned",  val: q.whatLearned },
                      { label: "Highlights",          val: q.highlights },
                      { label: "Challenges",          val: q.challenges },
                      { label: "Additional comments", val: q.comments },
                    ].filter(({ val }) => val).map(({ label, val }) => (
                      <div key={label}>
                        <p style={{ margin: "0 0 6px", fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.35)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</p>
                        <p style={{ margin: 0, fontSize: 14, color: "rgba(255,255,255,0.7)", lineHeight: 1.6, background: "rgba(255,255,255,0.04)", borderRadius: 10, padding: "10px 12px" }}>{val}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const ghostBtn:  React.CSSProperties = { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "8px 14px", color: "rgba(255,255,255,0.6)", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const purpleBtn: React.CSSProperties = { background: "linear-gradient(135deg,#6C63FF,#4F46E5)", border: "none", borderRadius: 10, padding: "8px 16px", color: "#fff", fontSize: 13, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" };
const inp:       React.CSSProperties = { padding: "8px 14px", background: "#161625", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, fontSize: 13, color: "#fff", outline: "none" };
