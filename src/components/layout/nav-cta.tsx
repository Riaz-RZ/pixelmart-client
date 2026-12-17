"use client";

import Link from "next/link";

import { useSession } from "@/lib/auth-client";
import {
  applicationHidesSellCta,
  useSellerApplication,
} from "@/lib/queries/users";
import { isRole } from "@/lib/rbac";
import { Button } from "@/components/ui/button";

/**
 * Role-aware navbar CTA (DESIGN_SYSTEM §9.1 / ROUTE_MAP §10):
 * - guest → nothing (the user menu carries Sign in / Get started)
 * - buyer → "Sell" (brand-ghost) → become-seller, hidden while an
 *   application is pending/approved (approval flips the role anyway)
 * - seller → "Seller Dashboard" (secondary)
 * - admin → "Admin Dashboard" (secondary)
 *
 * Frontend hiding is UX only — Express re-checks every request (AGENTS §5).
 */
export function NavCta({ className }: { className?: string }) {
  const { data: session, isPending } = useSession();

  const role =
    session !== undefined && session !== null
      ? isRole(session.user.role)
        ? session.user.role
        : "buyer"
      : null;
  const isBuyer = role === "buyer";

  const application = useSellerApplication(!isPending && isBuyer);

  if (isPending || role === null) return null;

  if (role === "seller") {
    return (
      <Button asChild variant="secondary" size="sm" className={className}>
        <Link href="/dashboard/seller">Seller Dashboard</Link>
      </Button>
    );
  }

  if (role === "admin") {
    return (
      <Button asChild variant="secondary" size="sm" className={className}>
        <Link href="/dashboard/admin">Admin Dashboard</Link>
      </Button>
    );
  }

  if (applicationHidesSellCta(application.data?.application)) return null;

  return (
    <Button asChild variant="brand-ghost" size="sm" className={className}>
      <Link href="/dashboard/become-seller">Sell</Link>
    </Button>
  );
}
