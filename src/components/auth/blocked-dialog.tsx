"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { onAccountBlocked } from "@/lib/blocked";
import { signOut } from "@/lib/auth-client";
import { clearJwtToken } from "@/lib/jwt-token";

/**
 * Global blocked-account dialog (plan §13.3 / ROUTE_MAP §11).
 *
 * Subscribes to the `ACCOUNT_BLOCKED` notices fired by `lib/api.ts`, so a
 * block applies no matter which call fails first (purchase, upload, dashboard
 * read…). The only action is sign-out: `clearJwtToken()` → `signOut()` →
 * `/login?blocked=1`, where the login page explains what happened.
 */
export function BlockedDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(
    () => onAccountBlocked(() => setOpen(true)),
    [],
  );

  async function onSignOut() {
    setSigningOut(true);
    clearJwtToken();
    const { error } = await signOut();
    if (error) {
      // Even a failed sign-out must leave the blocked screen — the session
      // cookie alone grants nothing (Express re-checks status per request).
      toast.error(error.message || "Sign out failed. Please try again.");
    }
    // Close first (the dialog lives in the root layout, so it survives
    // navigation), then `replace` straight to the blocked notice. No
    // `router.refresh()` here: refreshing while still on the protected route
    // races the proxy, which would bounce to `/login?next=…` and drop
    // `blocked=1`.
    setOpen(false);
    router.replace("/login?blocked=1");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Account blocked</DialogTitle>
          <DialogDescription>
            This account has been blocked by an administrator, so you
            can&apos;t purchase, sell or use the dashboard. Contact support if
            you think this is a mistake.
          </DialogDescription>
        </DialogHeader>
        <Button onClick={() => void onSignOut()} loading={signingOut}>
          Sign out
        </Button>
      </DialogContent>
    </Dialog>
  );
}
