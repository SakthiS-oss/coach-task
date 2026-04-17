import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { verifyAdminToken, ADMIN_COOKIE } from "@/lib/auth";

async function checkAdmin(req: NextRequest) {
  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  return token ? verifyAdminToken(token) : false;
}

export async function GET(req: NextRequest) {
  if (!await checkAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  const templates = await db.collection("templates").find({}).sort({ createdAt: -1 }).toArray();
  return NextResponse.json(templates.map((t) => ({ ...t, _id: t._id.toString() })));
}

export async function POST(req: NextRequest) {
  if (!await checkAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { title, description, priority } = await req.json();
  if (!title) return NextResponse.json({ error: "Title required" }, { status: 400 });
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  const result = await db.collection("templates").insertOne({ title, description: description || "", priority: priority || "medium", createdAt: new Date().toISOString() });
  return NextResponse.json({ success: true, id: result.insertedId.toString() }, { status: 201 });
}
