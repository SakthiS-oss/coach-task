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
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Email failed: ${err}`);
  }
  return res.json();
}

// ── SMS via Twilio ────────────────────────────────────────────
export async function sendSMS(to: string, body: string) {
  const sid   = process.env.TWILIO_ACCOUNT_SID!;
  const token = process.env.TWILIO_AUTH_TOKEN!;
  const from  = process.env.TWILIO_PHONE_NUMBER!;
  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
      },
      body: new URLSearchParams({ To: to, From: from, Body: body }).toString(),
    }
  );
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`SMS failed: ${err}`);
  }
  return res.json();
}

// ── Send both ─────────────────────────────────────────────────
export async function notifyCoach({
  email, phone, subject, html, sms,
}: { email?: string; phone?: string; subject: string; html: string; sms: string; }) {
  const results: string[] = [];
  if (email) {
    try { await sendEmail(email, subject, html); results.push("email:ok"); }
    catch (e: any) { results.push(`email:fail:${e.message}`); }
  }
  if (phone) {
    try { await sendSMS(phone, sms); results.push("sms:ok"); }
    catch (e: any) { results.push(`sms:fail:${e.message}`); }
  }
  return results;
}

// ── Email HTML templates ──────────────────────────────────────
function emailWrap(content: string) {
  return `<!DOCTYPE html><html><body style="margin:0;padding:32px 16px;background:#0F0F1A;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;margin:0 auto;">
<tr><td style="background:#161625;border-radius:20px;overflow:hidden;">
  <div style="background:linear-gradient(135deg,#6C63FF,#4F46E5);padding:28px 28px 24px;">
    <div style="font-size:13px;font-weight:700;color:rgba(255,255,255,0.7);text-transform:uppercase;letter-spacing:.08em;margin-bottom:6px;">Coach Tasks</div>
    <h1 style="margin:0;font-size:22px;font-weight:800;color:#fff;">${content.split('||TITLE||')[1] || 'Task Reminder'}</h1>
  </div>
  <div style="padding:24px 28px;">
    ${content.split('||BODY||')[1] || ''}
  </div>
  <div style="padding:16px 28px 24px;border-top:1px solid rgba(255,255,255,0.06);text-align:center;">
    <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.25);">Sent by Coach Tasks · Log in to update your status</p>
  </div>
</td></tr>
</table>
</body></html>`;
}

function row(label: string, value: string) {
  return `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
    <span style="font-size:13px;color:rgba(255,255,255,0.45);">${label}</span>
    <span style="font-size:13px;color:#fff;font-weight:600;">${value}</span>
  </div>`;
}

function priorityColor(p: string) {
  return p === "high" ? "#EF4444" : p === "medium" ? "#F59E0B" : "#22C55E";
}

export function assignedEmail(coachName: string, title: string, description: string, priority: string, dueDate: string): string {
  const body = `
    <p style="margin:0 0 18px;font-size:15px;color:rgba(255,255,255,0.75);">Hi <strong style="color:#fff;">${coachName}</strong>, a new task has been assigned to you.</p>
    <div style="background:#0F0F1A;border-radius:12px;padding:16px;margin-bottom:16px;">
      <div style="font-size:17px;font-weight:800;color:#fff;margin-bottom:12px;">${title}</div>
      ${row("Priority", `<span style="color:${priorityColor(priority)};text-transform:capitalize;">${priority}</span>`)}
      ${dueDate ? row("Due", dueDate) : ""}
      ${description ? `<p style="margin:12px 0 0;font-size:13px;color:rgba(255,255,255,0.5);line-height:1.6;">${description}</p>` : ""}
    </div>`;
  return emailWrap(`||TITLE||New Task Assigned||BODY||${body}`);
}

export function dueTodayEmail(coachName: string, title: string, dueDate: string, priority: string): string {
  const body = `
    <p style="margin:0 0 18px;font-size:15px;color:rgba(255,255,255,0.75);">Hi <strong style="color:#fff;">${coachName}</strong>, this task is due <strong style="color:#F59E0B;">today</strong>.</p>
    <div style="background:#0F0F1A;border-radius:12px;padding:16px;">
      <div style="font-size:17px;font-weight:800;color:#fff;margin-bottom:12px;">${title}</div>
      ${row("Due", dueDate)}
      ${row("Priority", `<span style="color:${priorityColor(priority)};text-transform:capitalize;">${priority}</span>`)}
    </div>`;
  return emailWrap(`||TITLE||Task Due Today||BODY||${body}`);
}

export function overdueEmail(coachName: string, title: string, dueDate: string, priority: string): string {
  const body = `
    <p style="margin:0 0 18px;font-size:15px;color:rgba(255,255,255,0.75);">Hi <strong style="color:#fff;">${coachName}</strong>, this task is <strong style="color:#EF4444;">overdue</strong> and hasn't been marked as done yet.</p>
    <div style="background:#0F0F1A;border-radius:12px;padding:16px;">
      <div style="font-size:17px;font-weight:800;color:#fff;margin-bottom:12px;">${title}</div>
      ${row("Was due", dueDate)}
      ${row("Priority", `<span style="color:${priorityColor(priority)};text-transform:capitalize;">${priority}</span>`)}
    </div>
    <p style="margin:16px 0 0;font-size:13px;color:rgba(255,255,255,0.4);">Please log in and update this task as soon as possible.</p>`;
  return emailWrap(`||TITLE||Overdue Task||BODY||${body}`);
}
