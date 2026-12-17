import { DashboardShell } from "@/components/dashboard/dashboard-shell";

/**
 * Dashboard shell for all three roles (ROUTE_MAP §3).
 *
 * TODO(Phase 1 — auth): wrap with `requireAuth()` (and per-section
 * `requireCapability()` in the child layouts). Until Better Auth lands this
 * renders the shell for local development only — Express remains the
 * authoritative gate for all data (AGENTS §5).
 */
export default function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <DashboardShell>{children}</DashboardShell>;
}
