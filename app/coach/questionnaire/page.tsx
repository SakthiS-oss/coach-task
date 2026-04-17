"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const STAR_LABELS: Record<number, string> = { 1: "Poor", 2: "Below average", 3: "Average", 4: "Good", 5: "Excellent" };

function StarPicker({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div style={{ marginBottom: 20 }}>
      <label style={lbl}>{label}</label>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        {[1, 2, 3, 4, 5].map((v) => (
          <span key={v} onClick={() => onChange(v)} onMouseEnter={() => setHover(v)} onMouseLeave={() => setHover(0)}
            style={{ fontSize: 32, cursor: "pointer", color: v <= (hover || value) ? "#FFE66D" : "rgba(255,255,255,0.15)", lineHeight: 1 }}>★</span>
        ))}
        {(hover || value) > 0 && <span style={{ fontSize: 13, color: "rgba(255,255,255,0.4)", marginLeft: 4 }}>{STAR_LABELS[hover || value]}</span>}
      </div>
    </div>
  );
}

export default function QuestionnairePage() {
  const router = useRouter();
  const [coachName, setCoachName] = useState("");
  const [form, setForm] = useState({
    schoolName: "", visitDate: "", overallExperience: 0,
    whatLearned: "", highlights: "", challenges: "",
    studentEngagement: 0, facilityRating: 0,
    wouldReturn: "yes", comments: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [done,       setDone]       = useState(false);
  const [error,      setError]      = useState("");
  const [past,       setPast]       = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/coach/me").then(r => r.json()).then(d => {
      if (!d.coach) { router.push("/coach/login"); return; }
      setCoachName(d.coach.coachName);
    });
    fetch("/api/coach/questionnaire").then(r => r.json()).then(setPast);
  }, [router]);

  const set = (k: string, v: any) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async () => {
    if (!form.schoolName || !form.visitDate || !form.overallExperience) {
      setError("Please fill in school name, visit date and overall experience."); return;
    }
    setError(""); setSubmitting(true);
    try {
      const res = await fetch("/api/coach/questionnaire", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
      });
      if (!res.ok) { const d = await res.json(); setError(d.error || "Failed"); return; }
      setDone(true);
      fetch("/api/coach/questionnaire").then(r => r.json()).then(setPast);
    } catch { setError("Connection error."); }
    finally { setSubmitting(false); }
  };

  const reset = () => {
    setForm({ schoolName: "", visitDate: "", overallExperience: 0, whatLearned: "", highlights: "", challenges: "", studentEngagement: 0, facilityRating: 0, wouldReturn: "yes", comments: "" });
    setDone(false); setError("");
  };

  return (
    <div style={{ minHeight: "100dvh", background: "#0F0F1A", fontFamily: "'Nunito Sans', sans-serif", display: "flex", flexDirection: "column" }}>

      {/* Header */}
      <div style={{ background: "linear-gradient(135deg,#1a1206,#161625)", borderBottom: "1px solid rgba(255,255,255,0.06)", padding: "16px 20px", display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={() => router.push("/coach/tasks")} style={ghostBtn}>← Tasks</button>
        <div>
          <h1 style={{ fontFamily: "'Nunito', sans-serif", fontSize: 18, fontWeight: 900, color: "#fff", margin: 0 }}>School Questionnaire</h1>
          <p style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", margin: 0 }}>Submit your school visit report</p>
        </div>
      </div>

      {done ? (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 40, textAlign: "center", gap: 16 }}>
          <div style={{ width: 80, height: 80, borderRadius: "50%", background: "linear-gradient(135deg,#22C55E,#16A34A)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 38 }}>✓</div>
          <h2 style={{ fontFamily: "'Nunito', sans-serif", fontSize: 22, fontWeight: 900, color: "#fff", margin: 0 }}>Report submitted!</h2>
          <p style={{ fontSize: 14, color: "rgba(255,255,255,0.4)", maxWidth: 280, lineHeight: 1.6 }}>Your school visit questionnaire has been saved and sent to the admin team.</p>
          <button onClick={reset} style={{ marginTop: 8, padding: "13px 28px", background: "linear-gradient(135deg,#6C63FF,#4F46E5)", border: "none", borderRadius: 14, color: "#fff", fontSize: 15, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>Submit another</button>
        </div>
      ) : (
        <div style={{ flex: 1, overflowY: "auto", padding: "24px 20px 40px", display: "flex", flexDirection: "column", gap: 6 }}>

          {/* School info */}
          <div style={section}>
            <p style={sectionTitle}>🏫 School information</p>
            <label style={lbl}>School name *</label>
            <input value={form.schoolName} onChange={(e) => set("schoolName", e.target.value)} placeholder="e.g. Riverside Elementary" style={inp} />
            <label style={{ ...lbl, marginTop: 14 }}>Visit date *</label>
            <input type="date" value={form.visitDate} onChange={(e) => set("visitDate", e.target.value)} style={inp} />
          </div>

          {/* Ratings */}
          <div style={section}>
            <p style={sectionTitle}>⭐ Ratings</p>
            <StarPicker label="Overall experience *" value={form.overallExperience} onChange={(v) => set("overallExperience", v)} />
            <StarPicker label="Student engagement" value={form.studentEngagement} onChange={(v) => set("studentEngagement", v)} />
            <StarPicker label="Facility rating" value={form.facilityRating} onChange={(v) => set("facilityRating", v)} />
          </div>

          {/* Open questions */}
          <div style={section}>
            <p style={sectionTitle}>📝 Your experience</p>
            {[
              { key: "whatLearned",  label: "What did you learn from this visit?",          placeholder: "Key takeaways, insights, new approaches…" },
              { key: "highlights",   label: "What were the highlights?",                    placeholder: "Positive moments, standout students, great interactions…" },
              { key: "challenges",   label: "What challenges did you face?",                placeholder: "Difficulties, areas needing improvement…" },
            ].map(({ key, label, placeholder }) => (
              <div key={key} style={{ marginBottom: 16 }}>
                <label style={lbl}>{label}</label>
                <textarea value={(form as any)[key]} onChange={(e) => set(key, e.target.value)} placeholder={placeholder} rows={3}
                  style={{ ...inp, resize: "none" }} />
              </div>
            ))}
          </div>

          {/* Would return */}
          <div style={section}>
            <p style={sectionTitle}>🔄 Follow-up</p>
            <label style={lbl}>Would you return to this school?</label>
            <div style={{ display: "flex", gap: 10 }}>
              {["yes", "maybe", "no"].map((opt) => (
                <button key={opt} onClick={() => set("wouldReturn", opt)}
                  style={{ flex: 1, padding: "10px", background: form.wouldReturn === opt ? "rgba(108,99,255,0.25)" : "rgba(255,255,255,0.05)", border: form.wouldReturn === opt ? "1px solid rgba(108,99,255,0.5)" : "1px solid rgba(255,255,255,0.08)", borderRadius: 12, color: form.wouldReturn === opt ? "#a5b4fc" : "rgba(255,255,255,0.5)", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", textTransform: "capitalize" }}>
                  {opt === "yes" ? "✅ Yes" : opt === "maybe" ? "🤔 Maybe" : "❌ No"}
                </button>
              ))}
            </div>

            <label style={{ ...lbl, marginTop: 16 }}>Additional comments</label>
            <textarea value={form.comments} onChange={(e) => set("comments", e.target.value)} placeholder="Anything else you'd like to share with the team…" rows={4} style={{ ...inp, resize: "none" }} />
          </div>

          {error && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 12, padding: "12px 16px" }}><p style={{ margin: 0, fontSize: 13, color: "#FCA5A5" }}>{error}</p></div>}

          <button onClick={handleSubmit} disabled={submitting}
            style={{ padding: 16, background: submitting ? "#2a2a3a" : "linear-gradient(135deg,#6C63FF,#4F46E5)", color: submitting ? "#555" : "#fff", border: "none", borderRadius: 16, fontSize: 16, fontWeight: 800, cursor: submitting ? "not-allowed" : "pointer", fontFamily: "inherit", marginTop: 8 }}>
            {submitting ? "Submitting…" : "Submit questionnaire"}
          </button>

          {/* Past submissions */}
          {past.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: "rgba(255,255,255,0.3)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>Your past submissions ({past.length})</p>
              {past.map((q) => (
                <div key={q._id} style={{ background: "#161625", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "13px 16px", marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <p style={{ margin: 0, fontWeight: 700, fontSize: 14, color: "#fff" }}>{q.schoolName}</p>
                      <p style={{ margin: "3px 0 0", fontSize: 11, color: "rgba(255,255,255,0.35)" }}>{q.visitDate} · {"★".repeat(q.overallExperience)}{"☆".repeat(5 - q.overallExperience)}</p>
                    </div>
                    <span style={{ fontSize: 11, color: q.wouldReturn === "yes" ? "#86EFAC" : q.wouldReturn === "no" ? "#FCA5A5" : "#FCD34D", background: q.wouldReturn === "yes" ? "rgba(34,197,94,0.1)" : q.wouldReturn === "no" ? "rgba(239,68,68,0.1)" : "rgba(245,158,11,0.1)", borderRadius: 20, padding: "3px 10px", fontWeight: 700 }}>
                      {q.wouldReturn === "yes" ? "Would return" : q.wouldReturn === "no" ? "Would not return" : "Maybe return"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const lbl:         React.CSSProperties = { display: "block", fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.4)", letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 8 };
const inp:         React.CSSProperties = { width: "100%", padding: "13px 16px", background: "#0F0F1A", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 14, fontSize: 14, color: "#fff", outline: "none", boxSizing: "border-box" as const };
const section:     React.CSSProperties = { background: "#161625", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 18, padding: "20px", marginBottom: 14 };
const sectionTitle:React.CSSProperties = { fontFamily: "'Nunito', sans-serif", fontSize: 15, fontWeight: 800, color: "#fff", margin: "0 0 16px" };
const ghostBtn:    React.CSSProperties = { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "8px 14px", color: "rgba(255,255,255,0.6)", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
