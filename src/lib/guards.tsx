"use client";

import { Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { useSession } from "@/lib/auth-client";
import { hasCapability, isRole, type Capability } from "@/lib/rbac";

/**
 * Client-side capability guard (plan §7.3).
 *
 * Wraps children in `Suspense` with a "Checking access…" fallback while the
 * session resolves, then renders children only when the role holds the
 * capability. Guests go to login; mismatches go to `/unauthorized`.
 *
 * UX mirror only — the route layout's `requireCapability()` and the Express
 * API are the authoritative gates (AGENTS §5).
 */
export function RoleGuard({
  capability,
  children,
}: {
  capability: Capability;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AccessFallback />}>
      <RoleGate capability={capability}>{children}</RoleGate>
    </Suspense>
  );
}

function RoleGate({
  capability,
  children,
}: {
  capability: Capability;
  children: React.ReactNode;
}) {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  const role = session?.user.role;
  const allowed = isRole(role) && hasCapability(role, capability);
  const guest = !isPending && !session;

  useEffect(() => {
    if (isPending) return;
    if (guest) {
      const next = encodeURIComponent(window.location.pathname);
      router.replace(`/login?next=${next}`);
    } else if (!allowed) {
      router.replace("/unauthorized");
    }
  }, [isPending, guest, allowed, router]);

  if (isPending || !allowed) return <AccessFallback />;

  return <>{children}</>;
}

function AccessFallback() {
  return (
    <p
      role="status"
      className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground"
    >
      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      Checking access…
    </p>
  );
}
