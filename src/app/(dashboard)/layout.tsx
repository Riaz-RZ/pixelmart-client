import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { isRole } from "@/lib/rbac";
import { requireAuth } from "@/lib/session";
import type { Role } from "@/types/models";

/**
 * Dashboard shell for all three roles (ROUTE_MAP §3 / plan §8).
 *
 * Server guard: session required — proxy already bounced cookie-less
 * requests; this catches expired/invalid sessions and reads the real role
 * for the nav. A role outside the model is a backend data bug, so it falls
 * back to the buyer nav; the section guards and Express still decide what
 * is actually allowed (AGENTS §5).
 */
export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await requireAuth();
  const role: Role = isRole(session.user.role) ? session.user.role : "buyer";

  return <DashboardShell role={role}>{children}</DashboardShell>;
}
