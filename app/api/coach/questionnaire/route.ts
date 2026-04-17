import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { verifyCoachToken, COACH_COOKIE } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const token = req.cookies.get(COACH_COOKIE)?.value;
  const session = token ? await verifyCoachToken(token) : null;
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const {
    schoolName, visitDate, overallExperience, whatLearned,
    highlights, challenges, studentEngagement, facilityRating,
    wouldReturn, comments,
  } = body;

  if (!schoolName || !visitDate || !overallExperience) {
    return NextResponse.json({ error: "School name, visit date and overall experience rating are required" }, { status: 400 });
  }

  const doc = {
    coachId: session.coachId,
    coachName: session.coachName,
    schoolName: schoolName.trim(),
    visitDate,
    overallExperience: Number(overallExperience),
    whatLearned: (whatLearned || "").trim(),
    highlights: (highlights || "").trim(),
    challenges: (challenges || "").trim(),
    studentEngagement: Number(studentEngagement || 0),
    facilityRating: Number(facilityRating || 0),
    wouldReturn: wouldReturn || "yes",
    comments: (comments || "").trim(),
    submittedAt: new Date().toISOString(),
  };

  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  const result = await db.collection("questionnaires").insertOne(doc);

  return NextResponse.json({ success: true, id: result.insertedId.toString() }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const token = req.cookies.get(COACH_COOKIE)?.value;
  const session = token ? await verifyCoachToken(token) : null;
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  const qs = await db.collection("questionnaires")
    .find({ coachId: session.coachId })
    .sort({ submittedAt: -1 })
    .toArray();

  return NextResponse.json(qs.map((q) => ({ ...q, _id: q._id.toString() })));
}
