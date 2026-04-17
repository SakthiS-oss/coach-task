import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import clientPromise from "@/lib/mongodb";
import { signCoachToken, COACH_COOKIE } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { name, password } = await req.json();
  if (!name || !password) return NextResponse.json({ error: "Name and password required" }, { status: 400 });

  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  const coach = await db.collection("coaches").findOne({ name: { $regex: new RegExp(`^${name.trim()}$`, "i") } });

  if (!coach || !coach.passwordHash) return NextResponse.json({ error: "Invalid name or password" }, { status: 401 });

  const valid = await bcrypt.compare(password, coach.passwordHash);
  if (!valid) return NextResponse.json({ error: "Invalid name or password" }, { status: 401 });

  const token = await signCoachToken({ coachId: coach._id.toString(), coachName: coach.name });
  const res = NextResponse.json({ success: true, coach: { id: coach._id.toString(), name: coach.name } });
  res.cookies.set(COACH_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 60 * 60 * 24 * 7, path: "/" });
  return res;
}
