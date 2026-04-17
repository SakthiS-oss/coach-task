import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { verifyCoachToken, COACH_COOKIE } from "@/lib/auth";

async function getSession(req: NextRequest) {
  const token = req.cookies.get(COACH_COOKIE)?.value;
  return token ? verifyCoachToken(token) : null;
}

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  const coach = await db.collection("coaches").findOne({ _id: new ObjectId(session.coachId) });
  return NextResponse.json({ email: coach?.email || "", phone: coach?.phone || "" });
}

export async function PUT(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { email, phone } = await req.json();
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  await db.collection("coaches").updateOne(
    { _id: new ObjectId(session.coachId) },
    { $set: { email: email?.trim() || "", phone: phone?.trim() || "" } }
  );
  return NextResponse.json({ success: true });
}
