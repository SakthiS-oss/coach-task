import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import clientPromise from "@/lib/mongodb";

export async function GET() {
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  await db.collection("coaches").deleteOne({ name: "Demo Coach" });
  const passwordHash = await bcrypt.hash("password", 10);
  await db.collection("coaches").insertOne({ name: "Demo Coach", passwordHash });
  return NextResponse.json({ success: true, message: "Demo Coach created. Login: Demo Coach / password" });
}
