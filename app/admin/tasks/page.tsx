"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Priority = "high" | "medium" | "low";
type Status   = "todo" | "inprogress" | "done";

const PRIORITY_COLOR: Record<Priority, { bg: string; text: string; dot: string }> = {
  high:   { bg: "rgba(239,68,68,0.15)",   text: "#FCA5A5", dot: "#EF4444" },
  medium: { bg: "rgba(245,158,11,0.15)",  text: "#FCD34D", dot: "#F59E0B" },
  low:    { bg: "rgba(34,197,94,0.15)",   text: "#86EFAC", dot: "#22C55E" },
};
const STATUS_COLS: { key: Status; label: string; color: string }[] = [
  { key: "todo",       label: "To Do",       color: "#6C63FF" },
  { key: "inprogress", label: "In Progress", color: "#F59E0B" },
  { key: "done",       label: "Done",        color: "#22C55E" },
];

function formatDate(d: string, t?: string) {
  if (!d) return "";
  const s = new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return t ? `${s} ${t}` : s;
}
function isOverdue(d: string, status: Status) { return !!d && status !== "done" && new Date(d) < new Date(); }

export default function AdminTasksPage() {
  const router = useRouter();
  const [tasks,   setTasks]   = useState<any[]>([]);
  const [coaches, setCoaches] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [view,    setView]    = useState<"kanban" | "list">("kanban");

  // Create task
  const [showCreate,   setShowCreate]   = useState(false);
  const [newTitle,     setNewTitle]     = useState("");
  const [newDesc,      setNewDesc]      = useState("");
  const [newPriority,  setNewPriority]  = useState<Priority>("medium");
  const [newDue,       setNewDue]       = useState("");
  const [newDueTime,   setNewDueTime]   = useState("");
  const [newCoachId,   setNewCoachId]   = useState("");
  const [creating,     setCreating]     = useState(false);
  const [createError,  setCreateError]  = useState("");
  const [recurEnabled, setRecurEnabled] = useState(false);
  const [recurInterval,setRecurInterval]= useState(1);
  const [recurUnit,    setRecurUnit]    = useState<"days"|"weeks"|"months">("weeks");

  // Templates
  const [showTemplates,  setShowTemplates]  = useState(false);
  const [newTplTitle,    setNewTplTitle]    = useState("");
  const [newTplDesc,     setNewTplDesc]     = useState("");
  const [newTplPriority, setNewTplPriority] = useState<Priority>("medium");
  const [savingTpl,      setSavingTpl]      = useState(false);

  // Create coach
  const [showCoach,    setShowCoach]    = useState(false);
  const [newCoachName, setNewCoachName] = useState("");
  const [newCoachPass, setNewCoachPass] = useState("");
  const [coachCreating,setCoachCreating]= useState(false);
  const [coachError,   setCoachError]   = useState("");

  // Task detail
  const [selected,      setSelected]      = useState<any | null>(null);
  const [detailTab,     setDetailTab]     = useState<"comments"|"actions">("comments");
  const [comment,       setComment]       = useState("");
  const [posting,       setPosting]       = useState(false);
  const [newAction,     setNewAction]     = useState("");
  const [postingAction, setPostingAction] = useState(false);

  // Filters
  const [filterCoach,    setFilterCoach]    = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoading(true);
    const [tRes, cRes, tmplRes] = await Promise.all([
      fetch("/api/admin/tasks"), fetch("/api/admin/coaches"), fetch("/api/admin/templates"),
    ]);
    if (tRes.status === 401) { router.push("/admin/login"); return; }
    setTasks(await tRes.json());
    setCoaches(await cRes.json());
    setTemplates(await tmplRes.json());
    setLoading(false);
  };

  const filtered = tasks.filter((t) => {
    if (filterCoach !== "all" && t.assignedCoachId !== filterCoach) return false;
    if (filterPriority !== "all" && t.priority !== filterPriority) return false;
    return true;
  });

  const handleCreate = async () => {
    if (!newTitle || !newCoachId) { setCreateError("Title and coach are required."); return; }
    setCreateError(""); setCreating(true);
    const coach = coaches.find((c) => c._id === newCoachId);
    await fetch("/api/admin/tasks", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newTitle, description: newDesc, priority: newPriority, dueDate: newDue, dueTime: newDueTime, assignedCoachId: newCoachId, assignedCoachName: coach?.name || "", recur: { enabled: recurEnabled, interval: recurInterval, unit: recurUnit } }),
    });
    setNewTitle(""); setNewDesc(""); setNewPriority("medium"); setNewDue(""); setNewDueTime(""); setNewCoachId(""); setRecurEnabled(false); setRecurInterval(1); setRecurUnit("weeks");
    setShowCreate(false); await loadAll(); setCreating(false);
  };

  const handleCreateCoach = async () => {
    if (!newCoachName || !newCoachPass) { setCoachError("Name and password required."); return; }
    setCoachError(""); setCoachCreating(true);
    const res = await fetch("/api/admin/coaches", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newCoachName, password: newCoachPass }) });
    const data = await res.json();
    if (!res.ok) { setCoachError(data.error || "Failed."); setCoachCreating(false); return; }
    setNewCoachName(""); setNewCoachPass(""); setShowCoach(false);
    await loadAll(); setCoachCreating(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this task?")) return;
    await fetch(`/api/admin/tasks/${id}`, { method: "DELETE" });
    setSelected(null); await loadAll();
  };

  const handleStatusChange = async (id: string, status: Status) => {
    await fetch(`/api/admin/tasks/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    await loadAll();
    if (selected?._id === id) setSelected((p: any) => p ? { ...p, status } : null);
  };

  const handleComment = async () => {
    if (!selected || !comment.trim()) return;
    setPosting(true);
    await fetch(`/api/admin/tasks/${selected._id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: comment }) });
    setComment(""); await loadAll();
    const updated = await (await fetch("/api/admin/tasks")).json();
    setSelected(updated.find((t: any) => t._id === selected._id) || null);
    setPosting(false);
  };

  const handleAddAction = async () => {
    if (!selected || !newAction.trim()) return;
    setPostingAction(true);
    await fetch(`/api/admin/tasks/${selected._id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actionItem: newAction }) });
    setNewAction(""); await loadAll();
    const updated = await (await fetch("/api/admin/tasks")).json();
    setSelected(updated.find((t: any) => t._id === selected._id) || null);
    setPostingAction(false);
  };

  const handleToggleAction = async (index: number) => {
    if (!selected) return;
    await fetch(`/api/admin/tasks/${selected._id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actionItemIndex: index }) });
    await loadAll();
    const updated = await (await fetch("/api/admin/tasks")).json();
    setSelected(updated.find((t: any) => t._id === selected._id) || null);
  };

  const logout = () => { document.cookie = "ct_admin=; max-age=0; path=/"; router.push("/"); };
  const tasksByStatus = (s: Status) => filtered.filter((t) => t.status === s);

  return (
    <div style={{ minHeight: "100dvh", background: "#0F0F1A", fontFamily: "'Nunito Sans', sans-serif", display: "flex", flexDirection: "column" }}>

      {/* Header */}
      <div style={{ background: "#161625", borderBottom: "1px solid rgba(255,255,255,0.06)", padding: "16px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0, flexWrap: "wrap", gap: 8 }}>
        <div>
          <h1 style={{ fontFamily: "'Nunito', sans-serif", fontSize: 20, fontWeight: 900, color: "#fff", margin: 0 }}>Admin Dashboard</h1>
          <p style={{ fontSize: 12, color: "rgba(255,255,255,0.35)", margin: 0 }}>{tasks.length} tasks · {coaches.length} coaches</p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button onClick={() => router.push("/admin/analytics")} style={ghostBtn}>📊 Analytics</button>
          <button onClick={() => router.push("/admin/questionnaires")} style={ghostBtn}>📝 Reports</button>
          <a href="/api/admin/export?type=tasks" style={{ ...ghostBtn, textDecoration: "none" }}>⬇ CSV</a>
          <button onClick={() => setShowTemplates(true)} style={ghostBtn}>📋 Templates</button>
          <button onClick={() => setShowCoach(true)} style={ghostBtn}>+ Coach</button>
          <button onClick={() => setShowCreate(true)} style={purpleBtn}>+ Task</button>
          <button onClick={logout} style={ghostBtn}>Sign out</button>
        </div>
      </div>

      {/* Filters + view toggle */}
      <div style={{ padding: "12px 24px", display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", borderBottom: "1px solid rgba(255,255,255,0.05)", flexShrink: 0 }}>
        <select value={filterCoach} onChange={(e) => setFilterCoach(e.target.value)} style={sel}>
          <option value="all">All coaches</option>
          {coaches.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} style={sel}>
          <option value="all">All priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <div style={{ marginLeft: "auto", display: "flex", background: "#161625", borderRadius: 10, overflow: "hidden", border: "1px solid rgba(255,255,255,0.08)" }}>
          {(["kanban", "list"] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} style={{ padding: "7px 16px", background: view === v ? "rgba(108,99,255,0.3)" : "none", border: "none", color: view === v ? "#a5b4fc" : "rgba(255,255,255,0.35)", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              {v === "kanban" ? "⬛ Kanban" : "☰ List"}
            </button>
          ))}
        </div>
      </div>

      {/* Main content */}
      <div style={{ flex: 1, overflow: "auto", padding: "20px 24px" }}>
        {loading && <p style={{ color: "rgba(255,255,255,0.3)", textAlign: "center", marginTop: 60 }}>Loading…</p>}

        {!loading && view === "kanban" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, minWidth: 700 }}>
            {STATUS_COLS.map((col) => (
              <div key={col.key}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: col.color }} />
                  <span style={{ fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,0.5)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{col.label}</span>
                  <span style={{ marginLeft: "auto", fontSize: 12, color: "rgba(255,255,255,0.3)", background: "rgba(255,255,255,0.06)", borderRadius: 20, padding: "2px 8px" }}>{tasksByStatus(col.key).length}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {tasksByStatus(col.key).map((t) => <TaskCard key={t._id} task={t} onClick={() => { setSelected(t); setDetailTab("comments"); }} />)}
                  {tasksByStatus(col.key).length === 0 && <div style={{ border: "1px dashed rgba(255,255,255,0.08)", borderRadius: 14, padding: "24px", textAlign: "center", color: "rgba(255,255,255,0.2)", fontSize: 13 }}>No tasks</div>}
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && view === "list" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {filtered.length === 0 && <p style={{ color: "rgba(255,255,255,0.3)", textAlign: "center", marginTop: 40 }}>No tasks found</p>}
            {filtered.map((t) => (
              <div key={t._id} onClick={() => { setSelected(t); setDetailTab("comments"); }} style={{ background: "#161625", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "14px 18px", display: "flex", alignItems: "center", gap: 14, cursor: "pointer" }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(108,99,255,0.4)")}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)")}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: PRIORITY_COLOR[t.priority as Priority].dot, flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 15, color: t.status === "done" ? "rgba(255,255,255,0.35)" : "#fff", textDecoration: t.status === "done" ? "line-through" : "none", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.title}</div>
                  <div style={{ fontSize: 12, color: "rgba(255,255,255,0.35)", marginTop: 3 }}>{t.assignedCoachName}</div>
                </div>
                <StatusBadge status={t.status} />
                {(t.actionItems || []).length > 0 && <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>✅ {(t.actionItems || []).filter((a: any) => a.done).length}/{(t.actionItems || []).length}</span>}
                {t.dueDate && <span style={{ fontSize: 11, color: isOverdue(t.dueDate, t.status) ? "#FCA5A5" : "rgba(255,255,255,0.3)", flexShrink: 0 }}>{formatDate(t.dueDate, t.dueTime)}</span>}
                {t.comments?.length > 0 && <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>💬 {t.comments.length}</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CREATE TASK MODAL */}
      {showCreate && (
        <Modal title="New task" onClose={() => setShowCreate(false)}>
          <label style={mlbl}>Title</label>
          <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Task title" style={minp} />
          <label style={{ ...mlbl, marginTop: 14 }}>Description</label>
          <textarea value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Optional details…" rows={3} style={{ ...minp, resize: "none" }} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 14 }}>
            <div>
              <label style={mlbl}>Assign to</label>
              <select value={newCoachId} onChange={(e) => setNewCoachId(e.target.value)} style={minp}>
                <option value="">Select coach</option>
                {coaches.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label style={mlbl}>Priority</label>
              <select value={newPriority} onChange={(e) => setNewPriority(e.target.value as Priority)} style={minp}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 14 }}>
            <div><label style={mlbl}>Due date</label><input type="date" value={newDue} onChange={(e) => setNewDue(e.target.value)} style={minp} /></div>
            <div><label style={mlbl}>Due time</label><input type="time" value={newDueTime} onChange={(e) => setNewDueTime(e.target.value)} style={minp} /></div>
          </div>
          <div style={{ marginTop: 14, padding: "14px 16px", background: "rgba(255,255,255,0.03)", borderRadius: 12, border: "1px solid rgba(255,255,255,0.07)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: recurEnabled ? 12 : 0 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,0.7)" }}>🔁 Recurring task</span>
              <button onClick={() => setRecurEnabled(!recurEnabled)} style={{ background: recurEnabled ? "rgba(108,99,255,0.3)" : "rgba(255,255,255,0.06)", border: `1px solid ${recurEnabled ? "rgba(108,99,255,0.5)" : "rgba(255,255,255,0.1)"}`, borderRadius: 20, padding: "4px 14px", color: recurEnabled ? "#a5b4fc" : "rgba(255,255,255,0.4)", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>{recurEnabled ? "On" : "Off"}</button>
            </div>
            {recurEnabled && (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 13, color: "rgba(255,255,255,0.5)" }}>Every</span>
                <input type="number" min={1} max={365} value={recurInterval} onChange={(e) => setRecurInterval(Number(e.target.value))} style={{ ...minp, width: 60, textAlign: "center" }} />
                <select value={recurUnit} onChange={(e) => setRecurUnit(e.target.value as any)} style={minp}>
                  <option value="days">days</option>
                  <option value="weeks">weeks</option>
                  <option value="months">months</option>
                </select>
              </div>
            )}
          </div>
          {createError && <p style={{ color: "#FCA5A5", fontSize: 13, marginTop: 10 }}>{createError}</p>}
          <button onClick={handleCreate} disabled={creating} style={{ ...purpleBtn, width: "100%", marginTop: 20, padding: "13px" }}>
            {creating ? "Creating…" : "Create task"}
          </button>
        </Modal>
      )}

      {/* CREATE COACH MODAL */}
      {showCoach && (
        <Modal title="New coach" onClose={() => setShowCoach(false)}>
          <label style={mlbl}>Coach name</label>
          <input value={newCoachName} onChange={(e) => setNewCoachName(e.target.value)} placeholder="e.g. Marcus Webb" style={minp} />
          <label style={{ ...mlbl, marginTop: 14 }}>Password</label>
          <input type="password" value={newCoachPass} onChange={(e) => setNewCoachPass(e.target.value)} placeholder="••••••••" style={minp} />
          {coachError && <p style={{ color: "#FCA5A5", fontSize: 13, marginTop: 10 }}>{coachError}</p>}
          <button onClick={handleCreateCoach} disabled={coachCreating} style={{ ...purpleBtn, width: "100%", marginTop: 20, padding: "13px" }}>
            {coachCreating ? "Creating…" : "Create coach"}
          </button>
        </Modal>
      )}

      {/* TEMPLATES MODAL */}
      {showTemplates && (
        <Modal title="Task templates" onClose={() => setShowTemplates(false)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16, maxHeight: 200, overflowY: "auto" }}>
            {templates.length === 0 && <p style={{ fontSize: 13, color: "rgba(255,255,255,0.3)", textAlign: "center", padding: "16px 0" }}>No templates yet</p>}
            {templates.map((t) => (
              <div key={t._id} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: "12px 14px", display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#fff" }}>{t.title}</p>
                  {t.description && <p style={{ margin: "3px 0 0", fontSize: 12, color: "rgba(255,255,255,0.4)" }}>{t.description}</p>}
                </div>
                <button onClick={() => { setNewTitle(t.title); setNewDesc(t.description); setNewPriority(t.priority); setShowTemplates(false); setShowCreate(true); }} style={{ padding: "6px 12px", background: "rgba(108,99,255,0.2)", border: "1px solid rgba(108,99,255,0.3)", borderRadius: 8, color: "#a5b4fc", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Use</button>
                <button onClick={async () => { await fetch(`/api/admin/templates/${t._id}`, { method: "DELETE" }); await loadAll(); }} style={{ padding: "6px 10px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 8, color: "#FCA5A5", fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>✕</button>
              </div>
            ))}
          </div>
          <div style={{ borderTop: "1px solid rgba(255,255,255,0.07)", paddingTop: 16 }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>Save new template</p>
            <input value={newTplTitle} onChange={(e) => setNewTplTitle(e.target.value)} placeholder="Template title" style={{ ...minp, marginBottom: 10 }} />
            <textarea value={newTplDesc} onChange={(e) => setNewTplDesc(e.target.value)} placeholder="Description (optional)" rows={2} style={{ ...minp, resize: "none", marginBottom: 10 }} />
            <select value={newTplPriority} onChange={(e) => setNewTplPriority(e.target.value as Priority)} style={{ ...minp, marginBottom: 10 }}>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <button onClick={async () => { if (!newTplTitle) return; setSavingTpl(true); await fetch("/api/admin/templates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: newTplTitle, description: newTplDesc, priority: newTplPriority }) }); setNewTplTitle(""); setNewTplDesc(""); setNewTplPriority("medium"); await loadAll(); setSavingTpl(false); }} disabled={savingTpl} style={{ ...purpleBtn, width: "100%", padding: "11px" }}>{savingTpl ? "Saving…" : "Save template"}</button>
          </div>
        </Modal>
      )}

      {/* TASK DETAIL PANEL */}
      {selected && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 100, display: "flex", alignItems: "flex-end", justifyContent: "center" }} onClick={() => setSelected(null)}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#161625", borderRadius: "24px 24px 0 0", width: "100%", maxWidth: 700, maxHeight: "90vh", display: "flex", flexDirection: "column", overflow: "hidden" }}>
            {/* Header */}
            <div style={{ padding: "20px 24px 16px", borderBottom: "1px solid rgba(255,255,255,0.07)", display: "flex", alignItems: "flex-start", gap: 12 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <PriorityBadge priority={selected.priority} />
                  <StatusBadge status={selected.status} />
                  {selected.dueDate && <span style={{ fontSize: 11, color: isOverdue(selected.dueDate, selected.status) ? "#FCA5A5" : "rgba(255,255,255,0.35)" }}>📅 {formatDate(selected.dueDate, selected.dueTime)}</span>}
                  {selected.recur?.enabled && <span style={{ fontSize: 11, color: "#a5b4fc", background: "rgba(108,99,255,0.15)", borderRadius: 20, padding: "2px 8px" }}>🔁 every {selected.recur.interval} {selected.recur.unit}</span>}
                </div>
                <h2 style={{ fontFamily: "'Nunito', sans-serif", fontSize: 18, fontWeight: 800, color: "#fff", margin: 0 }}>{selected.title}</h2>
                <p style={{ fontSize: 12, color: "rgba(255,255,255,0.35)", marginTop: 4 }}>Assigned to {selected.assignedCoachName}</p>
                {selected.description && <p style={{ fontSize: 14, color: "rgba(255,255,255,0.6)", marginTop: 10, lineHeight: 1.6 }}>{selected.description}</p>}
              </div>
              <button onClick={() => setSelected(null)} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.3)", fontSize: 22, cursor: "pointer", flexShrink: 0 }}>✕</button>
            </div>

            {/* Status changer */}
            <div style={{ padding: "12px 24px", borderBottom: "1px solid rgba(255,255,255,0.07)", display: "flex", gap: 8 }}>
              {STATUS_COLS.map((col) => (
                <button key={col.key} onClick={() => handleStatusChange(selected._id, col.key)}
                  style={{ flex: 1, padding: "8px", background: selected.status === col.key ? "rgba(108,99,255,0.25)" : "rgba(255,255,255,0.05)", border: selected.status === col.key ? "1px solid rgba(108,99,255,0.5)" : "1px solid transparent", borderRadius: 10, color: selected.status === col.key ? "#a5b4fc" : "rgba(255,255,255,0.4)", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                  {col.label}
                </button>
              ))}
              <button onClick={() => handleDelete(selected._id)} style={{ padding: "8px 14px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 10, color: "#FCA5A5", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Delete</button>
            </div>

            {/* Tabs */}
            <div style={{ padding: "0 24px", borderBottom: "1px solid rgba(255,255,255,0.07)", display: "flex", gap: 2 }}>
              {([["comments","💬 Chat"],["actions","✅ Actions"]] as const).map(([t, label]) => (
                <button key={t} onClick={() => setDetailTab(t)} style={{ padding: "10px 16px", background: "none", border: "none", borderBottom: detailTab === t ? "2px solid #6C63FF" : "2px solid transparent", color: detailTab === t ? "#a5b4fc" : "rgba(255,255,255,0.35)", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>{label}</button>
              ))}
            </div>

            {/* Tab content */}
            <div style={{ flex: 1, overflowY: "auto", padding: "16px 24px" }}>
              {detailTab === "comments" && (
                <>
                  {selected.comments?.length === 0 && <p style={{ fontSize: 13, color: "rgba(255,255,255,0.2)", textAlign: "center", padding: "20px 0" }}>No comments yet</p>}
                  {(selected.comments || []).map((c: any, i: number) => (
                    <div key={i} style={{ marginBottom: 12, display: "flex", gap: 10 }}>
                      <div style={{ width: 32, height: 32, borderRadius: "50%", background: c.role === "admin" ? "rgba(108,99,255,0.3)" : "rgba(245,158,11,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, color: c.role === "admin" ? "#a5b4fc" : "#FCD34D", flexShrink: 0 }}>{c.author[0].toUpperCase()}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                          <span style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>{c.author}</span>
                          <span style={{ fontSize: 11, color: "rgba(255,255,255,0.25)" }}>{new Date(c.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
                        </div>
                        <div style={{ fontSize: 14, color: "rgba(255,255,255,0.7)", lineHeight: 1.5, background: "rgba(255,255,255,0.04)", borderRadius: 10, padding: "8px 12px" }}>{c.text}</div>
                      </div>
                    </div>
                  ))}
                </>
              )}
              {detailTab === "actions" && (
                <>
                  <p style={{ fontSize: 12, color: "rgba(255,255,255,0.3)", marginBottom: 12 }}>
                    Follow-up action items · {(selected.actionItems || []).filter((a: any) => a.done).length}/{(selected.actionItems || []).length} done
                  </p>
                  {(selected.actionItems || []).length === 0 && <p style={{ fontSize: 13, color: "rgba(255,255,255,0.2)", textAlign: "center", padding: "16px 0" }}>No action items yet — add one below</p>}
                  {(selected.actionItems || []).map((a: any, i: number) => (
                    <div key={i} onClick={() => handleToggleAction(i)} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", background: "rgba(255,255,255,0.04)", borderRadius: 10, marginBottom: 8, cursor: "pointer" }}>
                      <div style={{ width: 20, height: 20, borderRadius: 6, border: a.done ? "none" : "2px solid rgba(255,255,255,0.2)", background: a.done ? "#22C55E" : "none", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        {a.done && <span style={{ fontSize: 12, color: "#fff" }}>✓</span>}
                      </div>
                      <span style={{ fontSize: 14, color: a.done ? "rgba(255,255,255,0.3)" : "#fff", textDecoration: a.done ? "line-through" : "none", flex: 1 }}>{a.text}</span>
                    </div>
                  ))}
                </>
              )}
            </div>

            {/* Input bar */}
            <div style={{ padding: "12px 24px 24px", borderTop: "1px solid rgba(255,255,255,0.07)", display: "flex", gap: 10 }}>
              {detailTab === "comments" && (
                <>
                  <input value={comment} onChange={(e) => setComment(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleComment()} placeholder="Add a comment…" style={{ flex: 1, padding: "11px 14px", background: "#0F0F1A", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 14, color: "#fff", outline: "none" }} />
                  <button onClick={handleComment} disabled={posting} style={{ ...purpleBtn, padding: "11px 18px", flexShrink: 0 }}>Send</button>
                </>
              )}
              {detailTab === "actions" && (
                <>
                  <input value={newAction} onChange={(e) => setNewAction(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleAddAction()} placeholder="Add action item…" style={{ flex: 1, padding: "11px 14px", background: "#0F0F1A", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 14, color: "#fff", outline: "none" }} />
                  <button onClick={handleAddAction} disabled={postingAction} style={{ ...purpleBtn, padding: "11px 18px", flexShrink: 0 }}>Add</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TaskCard({ task, onClick }: { task: any; onClick: () => void }) {
  const p = PRIORITY_COLOR[task.priority as Priority];
  const actionsDone = (task.actionItems || []).filter((a: any) => a.done).length;
  const actionsTotal = (task.actionItems || []).length;
  return (
    <div onClick={onClick} style={{ background: "#161625", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "14px 16px", cursor: "pointer" }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(108,99,255,0.4)")}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)")}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
        <span style={{ fontSize: 11, fontWeight: 700, background: p.bg, color: p.text, borderRadius: 20, padding: "3px 8px", textTransform: "capitalize" }}>{task.priority}</span>
        {task.dueDate && <span style={{ fontSize: 11, color: isOverdue(task.dueDate, task.status) ? "#FCA5A5" : "rgba(255,255,255,0.3)" }}>{formatDate(task.dueDate, task.dueTime)}</span>}
      </div>
      <p style={{ fontSize: 14, fontWeight: 700, color: task.status === "done" ? "rgba(255,255,255,0.35)" : "#fff", margin: 0, lineHeight: 1.4, textDecoration: task.status === "done" ? "line-through" : "none" }}>{task.title}</p>
      {task.description && <p style={{ fontSize: 12, color: "rgba(255,255,255,0.35)", marginTop: 6, lineHeight: 1.4, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as any }}>{task.description}</p>}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
        <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>{task.assignedCoachName}</span>
        <div style={{ display: "flex", gap: 8 }}>
          {actionsTotal > 0 && <span style={{ fontSize: 11, color: actionsDone === actionsTotal ? "#86EFAC" : "rgba(255,255,255,0.3)" }}>✅ {actionsDone}/{actionsTotal}</span>}
          {task.comments?.length > 0 && <span style={{ fontSize: 11, color: "rgba(255,255,255,0.25)" }}>💬 {task.comments.length}</span>}
        </div>
      </div>
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: "#161625", borderRadius: 24, padding: 28, width: "100%", maxWidth: 440, maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h3 style={{ fontFamily: "'Nunito', sans-serif", fontSize: 18, fontWeight: 800, color: "#fff", margin: 0 }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.3)", fontSize: 20, cursor: "pointer" }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: Status }) {
  const map = { todo: { bg: "rgba(108,99,255,0.15)", text: "#a5b4fc", label: "To Do" }, inprogress: { bg: "rgba(245,158,11,0.15)", text: "#FCD34D", label: "In Progress" }, done: { bg: "rgba(34,197,94,0.15)", text: "#86EFAC", label: "Done" } };
  const s = map[status];
  return <span style={{ fontSize: 11, fontWeight: 700, background: s.bg, color: s.text, borderRadius: 20, padding: "3px 8px" }}>{s.label}</span>;
}

function PriorityBadge({ priority }: { priority: Priority }) {
  const p = PRIORITY_COLOR[priority];
  return <span style={{ fontSize: 11, fontWeight: 700, background: p.bg, color: p.text, borderRadius: 20, padding: "3px 8px", textTransform: "capitalize" }}>{priority}</span>;
}

const ghostBtn:  React.CSSProperties = { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "8px 14px", color: "rgba(255,255,255,0.6)", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const purpleBtn: React.CSSProperties = { background: "linear-gradient(135deg,#6C63FF,#4F46E5)", border: "none", borderRadius: 10, padding: "8px 16px", color: "#fff", fontSize: 13, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" };
const sel:       React.CSSProperties = { background: "#161625", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "7px 12px", color: "rgba(255,255,255,0.6)", fontSize: 13, outline: "none", cursor: "pointer" };
const mlbl:      React.CSSProperties = { display: "block", fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.4)", letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 7 };
const minp:      React.CSSProperties = { width: "100%", padding: "11px 14px", background: "#0F0F1A", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 14, color: "#fff", outline: "none", boxSizing: "border-box" as const };
