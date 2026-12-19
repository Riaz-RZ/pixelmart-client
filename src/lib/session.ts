import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { hasCapability, isRole, type Capability } from "@/lib/rbac";

/**
 * Server session helpers (plan §7.3).
 *
 * Guards read with `disableCookieCache: true` so a role change or block is
 * visible immediately, without waiting for the 7-day cookie cache.
 *
 * These redirects are UX only — Express re-checks role + ownership on every
 * request and remains the authoritative gate (AGENTS §5).
 */

/** Fresh session for the current request, or `null`. */
export async function getSession() {
  const headerList = await headers();
  return auth.api.getSession({
    headers: headerList,
    query: { disableCookieCache: true },
  });
}

/** Requires a signed-in session; otherwise sends the user to login with `next`. */
export async function requireAuth() {
  const headerList = await headers();
  const session = await auth.api.getSession({
    headers: headerList,
    query: { disableCookieCache: true },
  });

  if (!session) {
    // `x-pathname` is set by proxy.ts on every matched route.
    const pathname = headerList.get("x-pathname") ?? "/dashboard";
    redirect(`/login?next=${encodeURIComponent(pathname)}`);
  }

  // Blocked accounts lose every protected page immediately (plan §13.3 /
  // ROUTE_MAP §11). The login page explains why; Express still enforces
  // this per API request — this redirect is the UX mirror only.
  if (session.user.status === "blocked") {
    redirect("/login?blocked=1");
  }

  return session;
}

/** Requires the session's role to hold `capability`; otherwise `/unauthorized`. */
export async function requireCapability(capability: Capability) {
  const session = await requireAuth();
  const role = session.user.role;

  if (!isRole(role) || !hasCapability(role, capability)) {
    redirect("/unauthorized");
  }

  return session;
}
