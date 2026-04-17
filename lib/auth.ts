import { SignJWT, jwtVerify } from "jose";

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || "fallback_dev_secret"
);

export const ADMIN_COOKIE = "ct_admin";
export const COACH_COOKIE = "ct_coach";

// ── Admin ──────────────────────────────────────
export async function signAdminToken(): Promise<string> {
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt().setExpirationTime("8h").sign(secret);
}
export async function verifyAdminToken(token: string): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(token, secret);
    return (payload as any).role === "admin";
  } catch { return false; }
}

// ── Coach ──────────────────────────────────────
export interface CoachSession { coachId: string; coachName: string; }

export async function signCoachToken(payload: CoachSession): Promise<string> {
  return new SignJWT({ ...payload, role: "coach" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt().setExpirationTime("7d").sign(secret);
}
export async function verifyCoachToken(token: string): Promise<CoachSession | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    if ((payload as any).role !== "coach") return null;
    return payload as unknown as CoachSession;
  } catch { return null; }
}
