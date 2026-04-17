"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Task, Status } from "@/lib/types";

const STATUS_COLS: { key: Status; label: string; color: string }[] = [
  { key: "todo",       label: "To Do",       color: "#6C63FF" },
  { key: "inprogress", label: "In Progress", color: "#F59E0B" },
  { key: "done",       label: "Done",        color: "#22C55E" },
];

const PRIORITY_DOT: Record<string, string> = { high: "#EF4444", medium: "#F59E0B", low: "#22C55E" };
const PRIORITY_TEXT: Record<string, { bg: string; text: string }> = {
  high:   { bg: "rgba(239,68,68,0.15)",  text: "#FCA5A5" },
  medium: { bg: "rgba(245,158,11,0.15)", text: "#FCD34D" },
  low:    { bg: "rgba(34,197,94,0.15)",  text: "#86EFAC" },
};

function formatDate(d: string) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
function isOverdue(d: string, status: Status) {
  return !!d && status !== "done" && new Date(d) < new Date();
}

export default function CoachTasksPage() {
  const router = useRouter();
  const [coachName, setCoachName] = useState("");
  const [tasks,     setTasks]     = useState<Task[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [view,      setView]      = useState<"kanban" | "list">("kanban");
  const [selected,  setSelected]  = useState<Task | null>(null);
  const [comment,   setComment]   = useState("");
  const [detailTab,  setDetailTab]  = useState<"comments"|"notes"|"files">("comments");
  const [newNote,    setNewNote]    = useState("");
  const [postingNote,setPostingNote]= useState(false);
  const [uploading,  setUploading]  = useState(false);
  const [posting,   setPosting]   = useState(false);

  useEffect(() => {
    fetch("/api/coach/me").then(r => r.json()).then(d => {
      if (!d.coach) { router.push("/coach/login"); return; }
      setCoachName(d.coach.coachName);
    });
    loadTasks();
  }, [router]);

  const loadTasks = async () => {
    setLoading(true);
    const res = await fetch("/api/coach/tasks");
    if (res.status === 401) { router.push("/coach/login"); return; }
    setTasks(await res.json());
    setLoading(false);
  };

  const handleStatus = async (id: string, status: Status) => {
    await fetch(`/api/coach/tasks/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    await loadTasks();
    if (selected?._id === id) setSelected((p) => p ? { ...p, status } : null);
  };

  const handleComment = async () => {
    if (!selected || !comment.trim()) return;
    setPosting(true);
    await fetch(`/api/coach/tasks/${selected._id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: comment }) });
    setComment("");
    await loadTasks();
    const updated = (await (await fetch("/api/coach/tasks")).json()) as Task[];
    setSelected(updated.find((t) => t._id === selected._id) || null);
    setPosting(false);
  };

  const handleNote = async () => {
    if (!selected || !newNote.trim()) return;
    setPostingNote(true);
    await fetch(`/api/coach/tasks/${selected._id}/notes`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: newNote }) });
    setNewNote("");
    await loadTasks();
    const updated = (await (await fetch("/api/coach/tasks")).json()) as Task[];
    setSelected(updated.find((t) => t._id === selected._id) || null);
    setPostingNote(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selected || !e.target.files?.[0]) return;
    setUploading(true);
    const fd = new FormData(); fd.append("file", e.target.files[0]);
    await fetch(`/api/coach/tasks/${selected._id}/files`, { method: "POST", body: fd });
    await loadTasks();
    const updated = (await (await fetch("/api/coach/tasks")).json()) as Task[];
    setSelected(updated.find((t) => t._id === selected._id) || null);
    setUploading(false);
    e.target.value = "";
  };

  const logout = () => { document.cookie = "ct_coach=; max-age=0; path=/"; router.push("/"); };
  const tasksByStatus = (s: Status) => tasks.filter((t) => t.status === s);
  const initials = coachName.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();

  const todo       = tasks.filter(t => t.status === "todo").length;
  const inprogress = tasks.filter(t => t.status === "inprogress").length;
  const done       = tasks.filter(t => t.status === "done").length;

  return (
    <div style={{ minHeight: "100dvh", background: "#0F0F1A", fontFamily: "'Nunito Sans', sans-serif", display: "flex", flexDirection: "column" }}>

      {/* Header */}
      <div style={{ background: "linear-gradient(135deg,#1a1206,#161625)", borderBottom: "1px solid rgba(255,255,255,0.06)", padding: "16px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 13, background: "linear-gradient(135deg,#F59E0B,#EF4444)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Nunito', sans-serif", fontWeight: 900, fontSize: 14, color: "#fff" }}>{initials}</div>
            <div>
              <h1 style={{ fontFamily: "'Nunito', sans-serif", fontSize: 17, fontWeight: 900, color: "#fff", margin: 0 }}>{coachName || "Loading…"}</h1>
              <p style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", margin: 0 }}>My tasks</p>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => router.push("/coach/settings")} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "7px 14px", color: "rgba(255,255,255,0.5)", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>⚙️ Settings</button>
          <button onClick={logout} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "7px 14px", color: "rgba(255,255,255,0.5)", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Sign out</button>
          <button onClick={() => router.push("/coach/questionnaire")} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "7px 14px", color: "rgba(255,255,255,0.5)", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>📝 Report</button>

        </div>
        </div>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
          {[
            { label: "To Do", count: todo, color: "#6C63FF" },
            { label: "In Progress", count: inprogress, color: "#F59E0B" },
            { label: "Done", count: done, color: "#22C55E" },
          ].map((s) => (
            <div key={s.label} style={{ background: "rgba(255,255,255,0.05)", borderRadius: 12, padding: "10px 12px", textAlign: "center" }}>
              <div style={{ fontFamily: "'Nunito', sans-serif", fontSize: 22, fontWeight: 900, color: s.color }}>{s.count}</div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", marginTop: 2, textTransform: "uppercase", letterSpacing: "0.06em" }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* View toggle */}
      <div style={{ padding: "12px 20px", borderBottom: "1px solid rgba(255,255,255,0.05)", display: "flex", justifyContent: "flex-end" }}>
        <div style={{ display: "flex", background: "#161625", borderRadius: 10, overflow: "hidden", border: "1px solid rgba(255,255,255,0.08)" }}>
          {(["kanban", "list"] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} style={{ padding: "7px 16px", background: view === v ? "rgba(245,158,11,0.2)" : "none", border: "none", color: view === v ? "#FCD34D" : "rgba(255,255,255,0.35)", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              {v === "kanban" ? "⬛ Kanban" : "☰ List"}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: "auto", padding: "16px 20px" }}>
        {loading && <p style={{ color: "rgba(255,255,255,0.3)", textAlign: "center", marginTop: 60 }}>Loading tasks…</p>}
        {!loading && tasks.length === 0 && <div style={{ textAlign: "center", marginTop: 80, color: "rgba(255,255,255,0.2)" }}><div style={{ fontSize: 48, marginBottom: 12 }}>📋</div><p style={{ fontSize: 15 }}>No tasks assigned yet</p></div>}

        {/* Kanban */}
        {!loading && view === "kanban" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14, minWidth: 600 }}>
            {STATUS_COLS.map((col) => (
              <div key={col.key}>
                <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 10 }}>
                  <div style={{ width: 7, height: 7, borderRadius: "50%", background: col.color }} />
                  <span style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.45)", textTransform: "uppercase", letterSpacing: "0.07em" }}>{col.label}</span>
                  <span style={{ marginLeft: "auto", fontSize: 11, color: "rgba(255,255,255,0.25)", background: "rgba(255,255,255,0.05)", borderRadius: 20, padding: "1px 7px" }}>{tasksByStatus(col.key).length}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                  {tasksByStatus(col.key).map((t) => (
                    <div key={t._id} onClick={() => setSelected(t)} style={{ background: "#161625", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "13px 14px", cursor: "pointer" }}
                      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(245,158,11,0.4)")}
                      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)")}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 7 }}>
                        <span style={{ fontSize: 10, fontWeight: 700, background: PRIORITY_TEXT[t.priority].bg, color: PRIORITY_TEXT[t.priority].text, borderRadius: 20, padding: "2px 7px", textTransform: "capitalize" }}>{t.priority}</span>
                        {t.dueDate && <span style={{ fontSize: 10, color: isOverdue(t.dueDate, t.status) ? "#FCA5A5" : "rgba(255,255,255,0.3)" }}>{formatDate(t.dueDate)}</span>}
                      </div>
                      <p style={{ fontSize: 13, fontWeight: 700, color: t.status === "done" ? "rgba(255,255,255,0.3)" : "#fff", margin: 0, lineHeight: 1.4, textDecoration: t.status === "done" ? "line-through" : "none" }}>{t.title}</p>
                      {t.comments.length > 0 && <p style={{ fontSize: 11, color: "rgba(255,255,255,0.25)", margin: "8px 0 0" }}>💬 {t.comments.length}</p>}
                    </div>
                  ))}
                  {tasksByStatus(col.key).length === 0 && <div style={{ border: "1px dashed rgba(255,255,255,0.07)", borderRadius: 12, padding: "20px", textAlign: "center", color: "rgba(255,255,255,0.15)", fontSize: 12 }}>Empty</div>}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* List */}
        {!loading && view === "list" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {tasks.map((t) => (
              <div key={t._id} onClick={() => setSelected(t)} style={{ background: "#161625", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "13px 16px", display: "flex", alignItems: "center", gap: 12, cursor: "pointer" }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(245,158,11,0.4)")}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)")}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: PRIORITY_DOT[t.priority], flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontWeight: 700, fontSize: 14, color: t.status === "done" ? "rgba(255,255,255,0.3)" : "#fff", textDecoration: t.status === "done" ? "line-through" : "none", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.title}</p>
                  {t.dueDate && <p style={{ margin: "3px 0 0", fontSize: 11, color: isOverdue(t.dueDate, t.status) ? "#FCA5A5" : "rgba(255,255,255,0.3)" }}>Due {formatDate(t.dueDate)}</p>}
                </div>
                <StatusBadge status={t.status} />
                {t.comments.length > 0 && <span style={{ fontSize: 11, color: "rgba(255,255,255,0.25)" }}>💬 {t.comments.length}</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Task detail panel */}
      {selected && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 100, display: "flex", alignItems: "flex-end" }} onClick={() => setSelected(null)}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#161625", borderRadius: "24px 24px 0 0", width: "100%", maxHeight: "88vh", display: "flex", flexDirection: "column" }}>

            {/* Detail header */}
            <div style={{ padding: "20px 20px 14px", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, background: PRIORITY_TEXT[selected.priority].bg, color: PRIORITY_TEXT[selected.priority].text, borderRadius: 20, padding: "3px 8px", textTransform: "capitalize" }}>{selected.priority} priority</span>
                    <StatusBadge status={selected.status} />
                    {selected.dueDate && <span style={{ fontSize: 11, color: isOverdue(selected.dueDate, selected.status) ? "#FCA5A5" : "rgba(255,255,255,0.35)" }}>📅 {formatDate(selected.dueDate)}</span>}
                  </div>
                  <h2 style={{ fontFamily: "'Nunito', sans-serif", fontSize: 18, fontWeight: 800, color: "#fff", margin: 0 }}>{selected.title}</h2>
                  {selected.description && <p style={{ fontSize: 13, color: "rgba(255,255,255,0.5)", marginTop: 8, lineHeight: 1.6 }}>{selected.description}</p>}
                </div>
                <button onClick={() => setSelected(null)} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.3)", fontSize: 22, cursor: "pointer", flexShrink: 0 }}>✕</button>
              </div>
            </div>

            {/* Move status */}
            <div style={{ padding: "10px 20px", borderBottom: "1px solid rgba(255,255,255,0.07)", display: "flex", gap: 8 }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.3)", textTransform: "uppercase", letterSpacing: "0.06em", margin: "auto 6px auto 0", flexShrink: 0 }}>Move to</p>
              {STATUS_COLS.filter(c => c.key !== selected.status).map((col) => (
                <button key={col.key} onClick={() => handleStatus(selected._id, col.key)}
                  style={{ flex: 1, padding: "8px", background: "rgba(255,255,255,0.05)", border: `1px solid rgba(255,255,255,0.1)`, borderRadius: 10, color: "rgba(255,255,255,0.6)", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                  {col.label}
                </button>
              ))}
            </div>

            {/* Tabs */}
            <div style={{ padding: "0 20px", borderBottom: "1px solid rgba(255,255,255,0.07)", display: "flex", gap: 2 }}>
              {([["comments","💬 Chat"], ["notes","📝 Notes"], ["files","📎 Files"]] as const).map(([t, label]) => (
                <button key={t} onClick={() => setDetailTab(t)} style={{ padding: "10px 14px", background: "none", border: "none", borderBottom: detailTab === t ? "2px solid #F59E0B" : "2px solid transparent", color: detailTab === t ? "#FCD34D" : "rgba(255,255,255,0.35)", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>{label}</button>
              ))}
            </div>

            {/* Tab content */}
            <div style={{ flex: 1, overflowY: "auto", padding: "14px 20px" }}>
              {detailTab === "comments" && (
                <>
                  {selected.comments.length === 0 && <p style={{ fontSize: 13, color: "rgba(255,255,255,0.2)", textAlign: "center", padding: "16px 0" }}>No comments yet</p>}
                  {selected.comments.map((c, i) => (
                    <div key={i} style={{ marginBottom: 12, display: "flex", gap: 10 }}>
                      <div style={{ width: 30, height: 30, borderRadius: "50%", background: c.role === "admin" ? "rgba(108,99,255,0.3)" : "rgba(245,158,11,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, color: c.role === "admin" ? "#a5b4fc" : "#FCD34D", flexShrink: 0 }}>{c.author[0].toUpperCase()}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", gap: 7, marginBottom: 4 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: "#fff" }}>{c.author}</span>
                          <span style={{ fontSize: 10, color: "rgba(255,255,255,0.25)" }}>{new Date(c.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                        </div>
                        <div style={{ fontSize: 13, color: "rgba(255,255,255,0.65)", lineHeight: 1.5, background: "rgba(255,255,255,0.04)", borderRadius: 10, padding: "8px 12px" }}>{c.text}</div>
                      </div>
                    </div>
                  ))}
                </>
              )}
              {detailTab === "notes" && (
                <>
                  <p style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", marginBottom: 12 }}>Log your progress — only visible to you and admin</p>
                  {(selected.progressNotes || []).length === 0 && <p style={{ fontSize: 13, color: "rgba(255,255,255,0.2)", textAlign: "center", padding: "16px 0" }}>No progress notes yet</p>}
                  {(selected.progressNotes || []).map((n: any, i: number) => (
                    <div key={i} style={{ marginBottom: 10, background: "rgba(255,255,255,0.04)", borderRadius: 10, padding: "10px 12px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: "#FCD34D" }}>{n.author}</span>
                        <span style={{ fontSize: 10, color: "rgba(255,255,255,0.25)" }}>{new Date(n.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                      </div>
                      <p style={{ margin: 0, fontSize: 13, color: "rgba(255,255,255,0.65)", lineHeight: 1.5 }}>{n.text}</p>
                    </div>
                  ))}
                </>
              )}
              {detailTab === "files" && (
                <>
                  <label style={{ display: "block", background: "rgba(255,255,255,0.05)", border: "1px dashed rgba(255,255,255,0.15)", borderRadius: 12, padding: "16px", textAlign: "center", cursor: "pointer", marginBottom: 14 }}>
                    <span style={{ fontSize: 13, color: uploading ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.6)" }}>{uploading ? "Uploading…" : "📎 Tap to upload a file (max 10MB)"}</span>
                    <input type="file" onChange={handleFileUpload} disabled={uploading} style={{ display: "none" }} />
                  </label>
                  {(selected.files || []).length === 0 && <p style={{ fontSize: 13, color: "rgba(255,255,255,0.2)", textAlign: "center" }}>No files attached</p>}
                  {(selected.files || []).map((f: any, i: number) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, background: "rgba(255,255,255,0.04)", borderRadius: 10, padding: "10px 12px", marginBottom: 8 }}>
                      <span style={{ fontSize: 20 }}>📄</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</p>
                        <p style={{ margin: 0, fontSize: 11, color: "rgba(255,255,255,0.35)" }}>{(f.size / 1024).toFixed(1)} KB · {f.uploadedBy}</p>
                      </div>
                      <a href={f.url} download={f.name} style={{ padding: "5px 10px", background: "rgba(108,99,255,0.2)", border: "1px solid rgba(108,99,255,0.3)", borderRadius: 8, color: "#a5b4fc", fontSize: 11, fontWeight: 700, textDecoration: "none" }}>↓</a>
                    </div>
                  ))}
                </>
              )}
            </div>

            {/* Input bar */}
            <div style={{ padding: "10px 20px 28px", borderTop: "1px solid rgba(255,255,255,0.07)", display: "flex", gap: 8 }}>
              {detailTab === "comments" && <>
                <input value={comment} onChange={(e) => setComment(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleComment()} placeholder="Reply to admin…" style={{ flex: 1, padding: "11px 14px", background: "#0F0F1A", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 14, color: "#fff", outline: "none" }} />
                <button onClick={handleComment} disabled={posting} style={{ padding: "11px 18px", background: posting ? "#2a2a1a" : "linear-gradient(135deg,#F59E0B,#EF4444)", border: "none", borderRadius: 12, color: "#fff", fontSize: 13, fontWeight: 800, cursor: posting ? "not-allowed" : "pointer", fontFamily: "inherit" }}>Send</button>
              </>}
              {detailTab === "notes" && <>
                <input value={newNote} onChange={(e) => setNewNote(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleNote()} placeholder="Add a progress note…" style={{ flex: 1, padding: "11px 14px", background: "#0F0F1A", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 14, color: "#fff", outline: "none" }} />
                <button onClick={handleNote} disabled={postingNote} style={{ padding: "11px 18px", background: postingNote ? "#2a2a1a" : "linear-gradient(135deg,#6C63FF,#4F46E5)", border: "none", borderRadius: 12, color: "#fff", fontSize: 13, fontWeight: 800, cursor: postingNote ? "not-allowed" : "pointer", fontFamily: "inherit" }}>Add</button>
              </>}
              {detailTab === "files" && <p style={{ margin: "auto", fontSize: 12, color: "rgba(255,255,255,0.25)" }}>Use the upload button above to attach files</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: Status }) {
  const map = { todo: { bg: "rgba(108,99,255,0.15)", text: "#a5b4fc", label: "To Do" }, inprogress: { bg: "rgba(245,158,11,0.15)", text: "#FCD34D", label: "In Progress" }, done: { bg: "rgba(34,197,94,0.15)", text: "#86EFAC", label: "Done" } };
  const s = map[status];
  return <span style={{ fontSize: 11, fontWeight: 700, background: s.bg, color: s.text, borderRadius: 20, padding: "3px 8px", whiteSpace: "nowrap" as const }}>{s.label}</span>;
}
