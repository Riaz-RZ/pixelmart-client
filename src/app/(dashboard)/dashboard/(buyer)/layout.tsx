import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getDashboardRoot, isRole } from "@/lib/rbac";
import { requireAuth } from "@/lib/session";
import type { Role } from "@/types/models";

/**
 * Buyer dashboard section — Overview, Purchases, Downloads, Reviews,
 * Wishlist, Become a Seller (plan §8).
 *
 * ROUTE_MAP §11 branch:
 * - buyer            → render the purchase section
 * - seller/admin at the EXACT `/dashboard` → their own dashboard root
 * - seller/admin on any other buyer path → `/unauthorized`
 *
 * The exact path comes from `x-pathname` (set by proxy.ts). UX only — the
 * API's `requireRole('buyer')` gates are authoritative (AGENTS §5).
 */
export default async function BuyerDashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await requireAuth();
  const role: Role = isRole(session.user.role) ? session.user.role : "buyer";

  if (role !== "buyer") {
    const headerList = await headers();
    const pathname = headerList.get("x-pathname") ?? "/dashboard";
    redirect(
      pathname === "/dashboard" ? getDashboardRoot(role) : "/unauthorized",
    );
  }

  return <>{children}</>;
}
