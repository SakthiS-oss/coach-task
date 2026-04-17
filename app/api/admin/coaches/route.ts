import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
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
  const coaches = await db.collection("coaches").find({}).toArray();
  return NextResponse.json(coaches.map((c) => ({ _id: c._id.toString(), name: c.name })));
}

export async function POST(req: NextRequest) {
  if (!await checkAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { name, password } = await req.json();
  if (!name || !password) return NextResponse.json({ error: "Name and password required" }, { status: 400 });

  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  const exists = await db.collection("coaches").findOne({ name: { $regex: new RegExp(`^${name}$`, "i") } });
  if (exists) return NextResponse.json({ error: "Coach already exists" }, { status: 409 });

  const passwordHash = await bcrypt.hash(password, 10);
  const result = await db.collection("coaches").insertOne({ name: name.trim(), passwordHash });
  return NextResponse.json({ success: true, id: result.insertedId.toString() }, { status: 201 });
}
