import { Logo } from "@/components/layout/logo";
import { Card, CardContent } from "@/components/ui/card";

/** Centred auth card shell (ROUTE_MAP §4). */
export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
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
