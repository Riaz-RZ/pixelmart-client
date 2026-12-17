import { redirect } from "next/navigation";

import { Logo } from "@/components/layout/logo";
import { Card, CardContent } from "@/components/ui/card";
import { getDashboardRoot, isRole } from "@/lib/rbac";
import { getSession } from "@/lib/session";

/**
 * Centred auth card shell (ROUTE_MAP §4). Already signed-in visitors are
 * sent to their own dashboard root instead of seeing the form again.
 */
export default async function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSession();
  if (session) {
    const role = isRole(session.user.role) ? session.user.role : "buyer";
    redirect(getDashboardRoot(role));
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4 py-12">
      <Logo />
      <Card className="w-full max-w-[400px] border-primary/10">
        <CardContent className="p-6">{children}</CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">
        © {new Date().getFullYear()} PixelMart
      </p>
    </div>
  );
}
