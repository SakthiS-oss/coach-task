"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function CoachSettingsPage() {
  const router = useRouter();
  const [email,   setEmail]   = useState("");
  const [phone,   setPhone]   = useState("");
  const [saving,  setSaving]  = useState(false);
  const [saved,   setSaved]   = useState(false);
  const [error,   setError]   = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/coach/settings").then(r => {
      if (r.status === 401) { router.push("/coach/login"); return null; }
      return r.json();
    }).then(d => {
      if (d) { setEmail(d.email || ""); setPhone(d.phone || ""); }
      setLoading(false);
    });
  }, [router]);

  const handleSave = async () => {
    setError(""); setSaving(true); setSaved(false);
    try {
      const res = await fetch("/api/coach/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, phone }),
      });
      if (!res.ok) { setError("Failed to save."); return; }
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch { setError("Connection error."); }
    finally { setSaving(false); }
  };

  return (
    <div style={{ minHeight: "100dvh", background: "#0F0F1A", fontFamily: "'Nunito Sans', sans-serif", display: "flex", flexDirection: "column" }}>
      <div style={{ background: "#161625", borderBottom: "1px solid rgba(255,255,255,0.06)", padding: "16px 20px", display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={() => router.push("/coach/tasks")} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "8px 14px", color: "rgba(255,255,255,0.6)", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>← Back</button>
        <div>
          <h1 style={{ fontFamily: "'Nunito', sans-serif", fontSize: 18, fontWeight: 900, color: "#fff", margin: 0 }}>Notification Settings</h1>
          <p style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", margin: 0 }}>Set where to receive task reminders</p>
        </div>
      </div>

      <div style={{ flex: 1, padding: "28px 20px", display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ background: "rgba(108,99,255,0.1)", border: "1px solid rgba(108,99,255,0.25)", borderRadius: 16, padding: "14px 18px" }}>
          <p style={{ margin: 0, fontSize: 13, color: "#a5b4fc", lineHeight: 1.6 }}>
            📬 You will receive reminders when a task is assigned to you, on the day it is due, and if it becomes overdue.
          </p>
        </div>

        <div style={{ background: "#161625", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 18, padding: "20px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: "rgba(108,99,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>✉️</div>
            <div>
              <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#fff" }}>Email reminders</p>
              <p style={{ margin: 0, fontSize: 12, color: "rgba(255,255,255,0.35)" }}>Detailed task info sent to your inbox</p>
            </div>
          </div>
          <label style={lbl}>Email address</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" style={inp} />
        </div>

        <div style={{ background: "#161625", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 18, padding: "20px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: "rgba(245,158,11,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>📱</div>
            <div>
              <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#fff" }}>SMS reminders</p>
              <p style={{ margin: 0, fontSize: 12, color: "rgba(255,255,255,0.35)" }}>Quick text alerts to your phone</p>
            </div>
          </div>
          <label style={lbl}>Phone number</label>
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 (555) 000-0000" style={inp} />
          <p style={{ margin: "8px 0 0", fontSize: 11, color: "rgba(255,255,255,0.25)" }}>Include country code, e.g. +1 for US</p>
        </div>

        {error && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 12, padding: "12px 16px" }}><p style={{ margin: 0, fontSize: 13, color: "#FCA5A5" }}>{error}</p></div>}
        {saved && <div style={{ background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.2)", borderRadius: 12, padding: "12px 16px" }}><p style={{ margin: 0, fontSize: 13, color: "#86EFAC" }}>Settings saved!</p></div>}

        <button onClick={handleSave} disabled={saving || loading}
          style={{ padding: 16, background: saving ? "#2a2a3a" : "linear-gradient(135deg,#6C63FF,#4F46E5)", color: saving ? "#555" : "#fff", border: "none", borderRadius: 16, fontSize: 16, fontWeight: 800, cursor: saving ? "not-allowed" : "pointer", fontFamily: "inherit" }}>
          {saving ? "Saving…" : "Save settings"}
        </button>
      </div>
    </div>
  );
}

const lbl: React.CSSProperties = { display: "block", fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.4)", letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 8 };
const inp: React.CSSProperties = { width: "100%", padding: "13px 16px", background: "#0F0F1A", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 14, fontSize: 15, color: "#fff", outline: "none", boxSizing: "border-box" as const };
