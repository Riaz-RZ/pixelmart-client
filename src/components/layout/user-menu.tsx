"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LayoutDashboard, LogOut, User as UserIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut, useSession } from "@/lib/auth-client";
import { clearJwtToken } from "@/lib/jwt-token";
import { getDashboardRoot, isRole } from "@/lib/rbac";
import { cn, initialsOf } from "@/lib/utils";

/**
 * Navbar account control (DESIGN_SYSTEM §9.2):
 * guest → Sign in / Get started; signed in → initials avatar opening a
 * dropdown with the role badge, Dashboard, Profile and Sign out.
 *
 * Sign-out order (plan §7.5): `clearJwtToken()` → `signOut()` → `/`.
 */
export function UserMenu() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  // Session resolving: keep the avatar's footprint to avoid a layout jump.
  if (isPending) {
    return (
      <span
        aria-hidden="true"
        className="inline-block size-8 rounded-full bg-surface-2"
      />
    );
  }

  if (!session) {
    return (
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/login">Sign in</Link>
        </Button>
        <Button asChild size="sm" className="hidden sm:inline-flex">
          <Link href="/signup">Get started</Link>
        </Button>
      </div>
    );
  }

  const role = isRole(session.user.role) ? session.user.role : "buyer";
  const dashboardHref = getDashboardRoot(role);

  async function onSignOut() {
    setSigningOut(true);
    clearJwtToken();
    const { error } = await signOut();
    if (error) {
      setSigningOut(false);
      toast.error(
        error.message || "Sign out failed. Please try again.",
      );
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Account menu for ${session.user.name}`}
          className="flex size-8 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-primary text-xs font-semibold text-primary-foreground transition-transform duration-tap hover:scale-105 focus-visible:outline-2 focus-visible:outline-ring"
        >
          {session.user.image ? (
            <Image
              src={session.user.image}
              alt=""
              width={32}
              height={32}
              className="size-8 object-cover"
            />
          ) : (
            initialsOf(session.user.name)
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="w-56">
        <DropdownMenuLabel className="space-y-0.5 p-2.5">
          <span className="block truncate text-sm font-semibold">
            {session.user.name}
          </span>
          <span className="block truncate text-xs font-normal text-muted-foreground">
            {session.user.email}
          </span>
          <span
            className={cn(
              "mt-1.5 inline-block rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground",
            )}
          >
            {role}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        <DropdownMenuItem asChild>
          <Link href={dashboardHref}>
            <LayoutDashboard aria-hidden="true" />
            Dashboard
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/dashboard/profile">
            <UserIcon aria-hidden="true" />
            Profile
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive [&_svg]:text-destructive"
          disabled={signingOut}
          onSelect={(e) => {
            e.preventDefault();
            void onSignOut();
          }}
        >
          <LogOut aria-hidden="true" />
          {signingOut ? "Signing out…" : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
