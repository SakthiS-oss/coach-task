import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken, ADMIN_COOKIE, verifyCoachToken, COACH_COOKIE } from "@/lib/auth";

const PUBLIC = ["/", "/admin/login", "/coach/login", "/api/admin/login", "/api/coach/login", "/api/seed", "/api/reminders"];
// Analytics and templates are admin-protected (handled by admin block below)

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/_next") || pathname.startsWith("/favicon")) return NextResponse.next();
  if (PUBLIC.some((p) => pathname === p || pathname.startsWith(p + "/"))) return NextResponse.next();

  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    const token = req.cookies.get(ADMIN_COOKIE)?.value;
    if (!token || !await verifyAdminToken(token)) return NextResponse.redirect(new URL("/admin/login", req.url));
    return NextResponse.next();
  }

  if (pathname.startsWith("/coach") || pathname.startsWith("/api/coach")) {
    const token = req.cookies.get(COACH_COOKIE)?.value;
    if (!token || !await verifyCoachToken(token)) return NextResponse.redirect(new URL("/coach/login", req.url));
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
