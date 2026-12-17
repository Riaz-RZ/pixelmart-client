"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { getJwtToken } from "@/lib/jwt-token";
import { getDashboardRoot, isRole } from "@/lib/rbac";

/**
 * Google OAuth completion (ROUTE_MAP §4 / plan §7.5) at `/auth/callback`.
 *
 * Better Auth has already set the session cookie before redirecting here;
 * this page reads the session fresh, warms the API JWT, toasts, then routes
 * by role (buyer → `/dashboard`, seller/admin → their own root).
 *
 * Lives OUTSIDE the `(auth)` group on purpose: that layout bounces
 * signed-in visitors to their dashboard, which would skip this step.
 */
export default function AuthCallbackPage() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const { data } = await authClient.getSession({
        query: { disableCookieCache: true },
      });
      if (cancelled) return;

      if (!data) {
        toast.error("Sign-in didn't complete. Please try again.");
        router.replace("/login");
        return;
      }

      // Warm the JWT (best effort — it mints lazily on first API call too).
      await getJwtToken({ force: true }).catch(() => null);
      if (cancelled) return;

      const role = isRole(data.user.role) ? data.user.role : "buyer";
      toast.success("Signed in");
      router.replace(getDashboardRoot(role));
    })().catch(() => {
      if (!cancelled) setFailed(true);
    });

    return () => {
      cancelled = true;
    };
  }, [router]);

  if (failed) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="space-y-1.5">
          <h1 className="font-display text-xl font-semibold">
            Sign-in didn&apos;t complete
          </h1>
          <p className="max-w-sm text-sm text-muted-foreground">
            Something went wrong while finishing the Google sign-in. Try again
            or use your email and password.
          </p>
        </div>
        <Button asChild>
          <Link href="/login">Back to sign in</Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
      <Loader2
        className="size-6 animate-spin text-brand-text"
        aria-hidden="true"
      />
      <p role="status" className="text-sm text-muted-foreground">
        Completing sign-in…
      </p>
    </main>
  );
}
