import { requireCapability } from "@/lib/session";

/**
 * Seller dashboard section — Overview, Products, Sales, Earnings, Reviews,
 * Store Profile (plan §8). `sell` capability only; buyers/admins are
 * bounced to `/unauthorized` by the guard (UX only — API is authoritative).
 */
export default async function SellerDashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireCapability("sell");
  return <>{children}</>;
}
