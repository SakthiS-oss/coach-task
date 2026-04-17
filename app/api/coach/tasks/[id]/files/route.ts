import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { verifyCoachToken, COACH_COOKIE } from "@/lib/auth";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const token = req.cookies.get(COACH_COOKIE)?.value;
  const session = token ? await verifyCoachToken(token) : null;
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });

    // 10MB limit
    if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: "File too large (max 10MB)" }, { status: 400 });

    const bytes  = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");
    const dataUrl = `data:${file.type};base64,${base64}`;

    const fileDoc = {
      name:       file.name,
      url:        dataUrl,
      size:       file.size,
      type:       file.type,
      uploadedBy: session.coachName,
      uploadedAt: new Date().toISOString(),
    };

    const client = await clientPromise;
    const db = client.db(process.env.MONGODB_DB);
    await db.collection("tasks").updateOne(
      { _id: new ObjectId(params.id), assignedCoachId: session.coachId },
      { $push: { files: fileDoc } as any, $set: { updatedAt: new Date().toISOString() } }
    );

    return NextResponse.json({ success: true, file: { name: file.name, size: file.size } });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
