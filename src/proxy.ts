import { NextResponse, type NextRequest } from "next/server";

/**
 * Next 16 proxy (plan §7.3) — deliberately cheap:
 *
 * - Matcher: the routes that must never render without a session
 *   (`/dashboard`, `/checkout`, `/wishlist`).
 * - Only checks for the Better Auth session cookie's PRESENCE — no DB, no
 *   role logic. Validity and roles are decided by the layouts'
 *   `requireAuth()`/`requireCapability()` and ultimately by Express
 *   (AGENTS §5: backend authorization is authoritative).
 * - Sets `x-pathname` so server layouts/guards can read the requested path
 *   (the `/dashboard` role branch in ROUTE_MAP §11 needs it).
 */

/**
 * Better Auth names the session cookie `__Secure-better-auth.session_token`
 * on HTTPS origins (production) but bare `better-auth.session_token` on
 * http://localhost (dev) — accept both, or every production dashboard
 * request bounces to /login even right after a successful sign-in.
 */
const SESSION_COOKIES = [
  "better-auth.session_token",
  "__Secure-better-auth.session_token",
];

export function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", request.nextUrl.pathname);

  const hasSession = SESSION_COOKIES.some((name) => request.cookies.has(name));
  if (!hasSession) {
    const login = new URL("/login", request.url);
    login.searchParams.set(
      "next",
      request.nextUrl.pathname + request.nextUrl.search,
    );
    return NextResponse.redirect(login);
  }

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/dashboard/:path*", "/checkout", "/wishlist"],
};
