"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error,    setError]    = useState("");
  const [loading,  setLoading]  = useState(false);

  const handleLogin = async () => {
    if (!username || !password) { setError("Please fill in both fields."); return; }
    setError(""); setLoading(true);
    try {
      const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
      if (!res.ok) { setError("Invalid credentials."); return; }
      router.push("/admin/tasks");
    } catch { setError("Connection error."); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ flex: 1, minHeight: "100dvh", display: "flex", flexDirection: "column", background: "linear-gradient(160deg,#1a1a3e,#0F0F1A)" }}>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "60px 28px 32px" }}>
        <div style={{ width: 72, height: 72, borderRadius: 22, background: "rgba(108,99,255,0.25)", border: "1px solid rgba(108,99,255,0.4)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, marginBottom: 16 }}>🔐</div>
        <h1 style={{ fontFamily: "'Nunito', sans-serif", fontSize: 26, fontWeight: 900, color: "#fff", margin: 0 }}>Admin Portal</h1>
        <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 13, marginTop: 6 }}>Sign in to manage tasks</p>
        <button onClick={() => router.push("/")} style={{ marginTop: 14, background: "none", border: "none", color: "rgba(255,255,255,0.35)", fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>← Back</button>
      </div>

      <div style={{ background: "#161625", borderRadius: "28px 28px 0 0", padding: "32px 28px 48px" }}>
        <label style={lbl}>Username</label>
        <input value={username} onChange={(e) => setUsername(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleLogin()} placeholder="admin" style={inp} />
        <label style={{ ...lbl, marginTop: 16 }}>Password</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleLogin()} placeholder="••••••••" style={inp} />
        {error && <div style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 10, padding: "10px 14px", marginTop: 16 }}><p style={{ margin: 0, fontSize: 13, color: "#FCA5A5" }}>{error}</p></div>}
        <button onClick={handleLogin} disabled={loading} style={{ width: "100%", marginTop: 24, padding: 16, background: loading ? "#2a2a4a" : "linear-gradient(135deg,#6C63FF,#4F46E5)", color: loading ? "#555" : "#fff", border: "none", borderRadius: 16, fontSize: 16, fontWeight: 800, cursor: loading ? "not-allowed" : "pointer", fontFamily: "inherit" }}>
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </div>
    </div>
  );
}
const lbl: React.CSSProperties = { display: "block", fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.4)", letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 8 };
const inp: React.CSSProperties = { width: "100%", padding: "13px 16px", background: "#0F0F1A", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 14, fontSize: 15, color: "#fff", outline: "none", boxSizing: "border-box" as const };
