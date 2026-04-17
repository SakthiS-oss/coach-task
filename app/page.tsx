"use client";
import { useRouter } from "next/navigation";

export default function LandingPage() {
  const router = useRouter();
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "40px 24px", gap: 20, minHeight: "100dvh" }}>
      <div style={{ textAlign: "center", marginBottom: 16 }}>
        <div style={{ fontSize: 52, marginBottom: 14 }}>📋</div>
        <h1 style={{ fontFamily: "'Nunito', sans-serif", fontSize: 30, fontWeight: 900, color: "#fff", margin: 0 }}>Coach Tasks</h1>
        <p style={{ fontSize: 14, color: "rgba(255,255,255,0.45)", marginTop: 8 }}>Task management for your coaching team</p>
      </div>

      {[
        { role: "Admin", emoji: "🔐", desc: "Create & manage tasks for coaches", href: "/admin/login", grad: "linear-gradient(135deg, #6C63FF, #4F46E5)" },
        { role: "Coach", emoji: "🏅", desc: "View & update your assigned tasks",  href: "/coach/login", grad: "linear-gradient(135deg, #F59E0B, #EF4444)" },
      ].map((r) => (
        <button key={r.role} onClick={() => router.push(r.href)}
          style={{ background: r.grad, border: "none", borderRadius: 24, padding: "28px 24px", display: "flex", alignItems: "center", gap: 18, cursor: "pointer", textAlign: "left", boxShadow: "0 8px 32px rgba(0,0,0,0.4)", transition: "transform 0.15s" }}
          onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.97)")}
          onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}>
          <div style={{ width: 64, height: 64, borderRadius: 20, background: "rgba(255,255,255,0.18)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, flexShrink: 0 }}>{r.emoji}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#fff", fontFamily: "'Nunito', sans-serif" }}>{r.role}</div>
            <div style={{ fontSize: 13, color: "rgba(255,255,255,0.75)", marginTop: 4 }}>{r.desc}</div>
          </div>
          <span style={{ fontSize: 24, color: "rgba(255,255,255,0.5)" }}>›</span>
        </button>
      ))}
    </div>
  );
}
