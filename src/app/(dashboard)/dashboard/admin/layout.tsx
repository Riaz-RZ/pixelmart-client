import { requireCapability } from "@/lib/session";

/**
 * Admin dashboard section — Users, Applications, Products, Orders,
 * Payments, Reviews, Coupons (plan §8). `moderate` capability only
 * (UX only — the API re-checks every request, AGENTS §5).
 */
export default async function AdminDashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireCapability("moderate");
  return <>{children}</>;
}
