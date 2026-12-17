import { NAV_SECTIONS, type NavSection } from "@/components/dashboard/nav-config";
import type { Role } from "@/types/models";

export type { Role };

/**
 * Role/capability model (plan §7.4 — approved decision: sellers cannot purchase).
 * Frontend guards are UX only; the Express API re-checks every request
 * (AGENTS §5: backend authorization is authoritative).
 */
export type Capability = "browse" | "purchase" | "sell" | "moderate";

export const ROLE_CAPABILITIES: Record<Role, readonly Capability[]> = {
  buyer: ["browse", "purchase"],
  seller: ["browse", "sell"],
  admin: ["browse", "moderate"],
};

export function hasCapability(role: Role, capability: Capability): boolean {
  return ROLE_CAPABILITIES[role].includes(capability);
}

/** Narrowing guard for session/user payloads (unknown values are never trusted). */
export function isRole(value: unknown): value is Role {
  return value === "buyer" || value === "seller" || value === "admin";
}

/** Navigation sections for a role — feeds sidebar, navbar and the `/dashboard` router. */
export function getNavSections(role: Role): NavSection[] {
  return NAV_SECTIONS[role];
}

/** Where `/dashboard` sends each role (ROUTE_MAP §11). */
export function getDashboardRoot(role: Role): string {
  switch (role) {
    case "seller":
      return "/dashboard/seller";
    case "admin":
      return "/dashboard/admin";
    default:
      return "/dashboard";
  }
}
