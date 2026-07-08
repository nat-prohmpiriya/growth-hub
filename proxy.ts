import { NextResponse, type NextRequest } from "next/server";

/**
 * Next 16 renamed `middleware` → `proxy` (same mechanics, same matcher).
 *
 * Gate everything behind the single-admin session cookie, except the login
 * page and the auth/health endpoints. Runs on the edge — reads env directly.
 */

const AUTH_COOKIE = "gh_session";
// /api/jobs/* is public to the proxy so cron's bearer request isn't redirected
// to /login — the job routes enforce their own bearer/session check.
const PUBLIC_PATHS = ["/login", "/api/auth/login", "/api/health", "/api/jobs"];

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (isPublic(pathname)) return NextResponse.next();

  const session = req.cookies.get(AUTH_COOKIE)?.value;
  if (session && session === process.env.SESSION_SECRET) {
    return NextResponse.next();
  }

  // API → 401 JSON; pages → redirect to /login
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  return NextResponse.redirect(url);
}

export const config = {
  // Skip Next internals and static assets.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.svg$).*)"],
};
