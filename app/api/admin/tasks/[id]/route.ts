import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { verifyAdminToken, ADMIN_COOKIE } from "@/lib/auth";
import { sendEmail, emailTaskCompleted } from "@/lib/notifications";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "sakthi.sadayappan1@gmail.com";

async function checkAdmin(req: NextRequest) {
  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  return token ? verifyAdminToken(token) : false;
}

// PATCH — update task fields or toggle action item
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  if (!await checkAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);

  // Toggle action item done
  if (body.actionItemIndex !== undefined) {
    const task = await db.collection("tasks").findOne({ _id: new ObjectId(params.id) });
    if (!task) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const items = task.actionItems || [];
    items[body.actionItemIndex].done = !items[body.actionItemIndex].done;
    await db.collection("tasks").updateOne(
      { _id: new ObjectId(params.id) },
      { $set: { actionItems: items, updatedAt: new Date().toISOString() } }
    );
    return NextResponse.json({ success: true });
  }

  await db.collection("tasks").updateOne(
    { _id: new ObjectId(params.id) },
    { $set: { ...body, updatedAt: new Date().toISOString() } }
  );
  return NextResponse.json({ success: true });
}

// DELETE — remove task
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  if (!await checkAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  await db.collection("tasks").deleteOne({ _id: new ObjectId(params.id) });
  return NextResponse.json({ success: true });
}

// POST — add comment or action item
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  if (!await checkAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);

  // Add action item
  if (body.actionItem) {
    const item = { text: body.actionItem.trim(), done: false, createdAt: new Date().toISOString() };
    await db.collection("tasks").updateOne(
      { _id: new ObjectId(params.id) },
      { $push: { actionItems: item } as any, $set: { updatedAt: new Date().toISOString() } }
    );
    return NextResponse.json({ success: true });
  }

  // Add comment
  const { text } = body;
  if (!text?.trim()) return NextResponse.json({ error: "Text required" }, { status: 400 });
  const comment = { author: "Admin", role: "admin", text: text.trim(), createdAt: new Date().toISOString() };
  await db.collection("tasks").updateOne(
    { _id: new ObjectId(params.id) },
    { $push: { comments: comment } as any, $set: { updatedAt: new Date().toISOString() } }
  );
  return NextResponse.json({ success: true });
}
