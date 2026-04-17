// ── Email via Resend ──────────────────────────────────────────
export async function sendEmail(to: string, subject: string, html: string) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from: "Coach Tasks <onboarding@resend.dev>",
      to: [to],
      subject,
      html,
    }),
  });
  if (!res.ok) throw new Error(`Email failed: ${await res.text()}`);
  return res.json();
}

// ── SMS via Twilio ────────────────────────────────────────────
export async function sendSMS(to: string, body: string) {
  const sid   = process.env.TWILIO_ACCOUNT_SID!;
  const token = process.env.TWILIO_AUTH_TOKEN!;
  const from  = process.env.TWILIO_PHONE_NUMBER!;
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
    },
    body: new URLSearchParams({ To: to, From: from, Body: body }).toString(),
  });
  if (!res.ok) throw new Error(`SMS failed: ${await res.text()}`);
  return res.json();
}

// ── Notify coach via email + SMS ─────────────────────────────
export async function notifyCoach({ email, phone, subject, html, sms }: {
  email?: string; phone?: string; subject: string; html: string; sms: string;
}) {
  const results: string[] = [];
  if (email) { try { await sendEmail(email, subject, html); results.push("email:ok"); } catch (e: any) { results.push(`email:fail:${e.message}`); } }
  if (phone) { try { await sendSMS(phone, sms); results.push("sms:ok"); }   catch (e: any) { results.push(`sms:fail:${e.message}`); } }
  return results;
}

// ── Email HTML templates ──────────────────────────────────────
function baseEmail(content: string) {
  return `<!DOCTYPE html><html><body style="margin:0;padding:32px 16px;background:#0F0F1A;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;">
    <tr><td style="background:#161625;border-radius:20px;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#6C63FF,#4F46E5);padding:28px 28px 24px;">
        <div style="font-size:13px;font-weight:700;color:rgba(255,255,255,0.7);text-transform:uppercase;letter-spacing:.08em;margin-bottom:6px;">Coach Tasks</div>
        <h1 style="margin:0;font-size:22px;font-weight:800;color:#fff;">Task Reminder</h1>
      </div>
      <div style="padding:24px 28px;">${content}</div>
      <div style="padding:16px 28px;border-top:1px solid rgba(255,255,255,0.06);text-align:center;">
        <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.25);">Coach Tasks — automated reminder</p>
      </div>
    </td></tr>
  </table></body></html>`;
}

function taskRow(label: string, value: string) {
  return `<tr><td style="padding:5px 0;font-size:13px;color:rgba(255,255,255,0.45);width:40%;">${label}</td><td style="padding:5px 0;font-size:13px;color:#fff;font-weight:600;">${value}</td></tr>`;
}

const PRIORITY_COLOR: Record<string, string> = { high: "#EF4444", medium: "#F59E0B", low: "#22C55E" };

function taskBlock(task: any) {
  const due = task.dueDate ? formatDue(task.dueDate, task.dueTime) : "No due date";
  return `
    <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:16px 18px;margin:16px 0;">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
        <span style="width:8px;height:8px;border-radius:50%;background:${PRIORITY_COLOR[task.priority] || "#888"};display:inline-block;"></span>
        <span style="font-size:16px;font-weight:800;color:#fff;">${task.title}</span>
      </div>
      ${task.description ? `<p style="margin:0 0 12px;font-size:13px;color:rgba(255,255,255,0.5);line-height:1.5;">${task.description}</p>` : ""}
      <table style="width:100%;border-collapse:collapse;">
        ${taskRow("Priority", task.priority.charAt(0).toUpperCase() + task.priority.slice(1))}
        ${taskRow("Due", due)}
      </table>
    </div>`;
}

function formatDue(date: string, time?: string) {
  const d = new Date(date);
  const dateStr = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  return time ? `${dateStr} at ${time}` : dateStr;
}

export function emailAssigned(coachName: string, task: any) {
  return baseEmail(`
    <p style="margin:0 0 4px;font-size:15px;color:rgba(255,255,255,0.6);">Hi ${coachName},</p>
    <p style="margin:0 0 16px;font-size:15px;color:#fff;font-weight:700;">You've been assigned a new task:</p>
    ${taskBlock(task)}
    <p style="margin:16px 0 0;font-size:13px;color:rgba(255,255,255,0.4);">Log in to view details and update your progress.</p>`);
}

export function emailDueToday(coachName: string, tasks: any[]) {
  return baseEmail(`
    <p style="margin:0 0 4px;font-size:15px;color:rgba(255,255,255,0.6);">Hi ${coachName},</p>
    <p style="margin:0 0 4px;font-size:15px;color:#fff;font-weight:700;">You have ${tasks.length} task${tasks.length > 1 ? "s" : ""} due today:</p>
    ${tasks.map((t) => taskBlock(t)).join("")}
    <p style="margin:16px 0 0;font-size:13px;color:rgba(255,255,255,0.4);">Log in to mark them complete.</p>`);
}

export function emailOverdue(coachName: string, tasks: any[]) {
  return baseEmail(`
    <p style="margin:0 0 4px;font-size:15px;color:rgba(255,255,255,0.6);">Hi ${coachName},</p>
    <p style="margin:0 0 4px;font-size:15px;color:#FCA5A5;font-weight:700;">You have ${tasks.length} overdue task${tasks.length > 1 ? "s" : ""}:</p>
    ${tasks.map((t) => taskBlock(t)).join("")}
    <p style="margin:16px 0 0;font-size:13px;color:rgba(255,255,255,0.4);">Please complete these as soon as possible.</p>`);
}

// ── Admin notification emails ─────────────────────────────────
export function emailTaskCompleted(coachName: string, taskTitle: string, completedAt: string): string {
  return `<!DOCTYPE html><html><body style="margin:0;padding:32px 16px;background:#0F0F1A;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;">
    <tr><td style="background:#161625;border-radius:20px;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#22C55E,#16A34A);padding:28px 28px 24px;">
        <div style="font-size:13px;font-weight:700;color:rgba(255,255,255,0.7);text-transform:uppercase;letter-spacing:.08em;margin-bottom:6px;">Coach Tasks</div>
        <h1 style="margin:0;font-size:22px;font-weight:800;color:#fff;">Task Completed ✓</h1>
      </div>
      <div style="padding:24px 28px;">
        <p style="margin:0 0 16px;font-size:15px;color:rgba(255,255,255,0.7);">A task has been marked as complete:</p>
        <div style="background:rgba(34,197,94,0.1);border:1px solid rgba(34,197,94,0.2);border-radius:14px;padding:16px 18px;margin-bottom:16px;">
          <p style="margin:0 0 8px;font-size:16px;font-weight:800;color:#fff;">${taskTitle}</p>
          <p style="margin:0;font-size:13px;color:rgba(255,255,255,0.5);">Completed by ${coachName} on ${new Date(completedAt).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
        </div>
      </div>
      <div style="padding:16px 28px;border-top:1px solid rgba(255,255,255,0.06);text-align:center;">
        <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.25);">Coach Tasks — automated notification</p>
      </div>
    </td></tr>
  </table></body></html>`;
}

export function emailTaskOverdueAdmin(tasks: any[]): string {
  const rows = tasks.map(t => `
    <div style="background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);border-radius:12px;padding:14px 16px;margin-bottom:10px;">
      <p style="margin:0 0 4px;font-size:15px;font-weight:800;color:#fff;">${t.title}</p>
      <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.45);">Assigned to ${t.assignedCoachName} · Due ${t.dueDate}${t.dueTime ? " at " + t.dueTime : ""}</p>
    </div>`).join("");
  return `<!DOCTYPE html><html><body style="margin:0;padding:32px 16px;background:#0F0F1A;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;">
    <tr><td style="background:#161625;border-radius:20px;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#EF4444,#DC2626);padding:28px 28px 24px;">
        <h1 style="margin:0;font-size:22px;font-weight:800;color:#fff;">⚠️ Overdue Tasks</h1>
        <p style="margin:6px 0 0;font-size:14px;color:rgba(255,255,255,0.8);">${tasks.length} task${tasks.length > 1 ? "s" : ""} past due date</p>
      </div>
      <div style="padding:24px 28px;">${rows}</div>
      <div style="padding:16px 28px;border-top:1px solid rgba(255,255,255,0.06);text-align:center;">
        <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.25);">Coach Tasks — automated notification</p>
      </div>
    </td></tr>
  </table></body></html>`;
}
