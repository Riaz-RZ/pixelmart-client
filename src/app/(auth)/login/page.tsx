"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import { toast } from "sonner";

import { SocialSignIn } from "@/components/auth/social-sign-in";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn } from "@/lib/auth-client";
import { getJwtToken } from "@/lib/jwt-token";

/** Same-origin path only — never an open redirect. */
function safeNext(value: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

/**
 * Sign-in (plan §7.5): `signIn.email` → warm the API JWT → route to `next`
 * (or `/dashboard`, which then routes by role per ROUTE_MAP §11).
 * Password rule is enforced server-side; the hint mirrors it (plan §7.1).
 *
 * `?blocked=1` is the landing spot after the global blocked dialog signs a
 * blocked account out (plan §13.3) — the notice explains why they can't get
 * back in until an admin unblocks them.
 */
export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ blocked?: string; next?: string }>;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const { blocked, next: nextParam } = use(searchParams);
  const showBlockedNotice = blocked === "1";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const next = safeNext(nextParam ?? null);

    setPending(true);
    const { error } = await signIn.email({
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
    });

    if (error) {
      setPending(false);
      toast.error(
        error.message || "Sign in failed. Check your details and try again.",
      );
      return;
    }

    // Warm the JWT so the first dashboard request doesn't wait (plan §7.2).
    await getJwtToken({ force: true }).catch(() => null);
    router.replace(next ?? "/dashboard");
    // `pending` stays true — the page is navigating away.
  }

  return (
    <div className="space-y-5">
      <div className="space-y-1.5 text-center">
        <h1 className="font-display text-xl font-semibold">Welcome back</h1>
        <p className="text-sm text-muted-foreground">
          Sign in to your PixelMart account
        </p>
      </div>

      {showBlockedNotice ? (
        <div
          role="alert"
          className="rounded-sm border border-destructive/30 bg-destructive/5 p-3 text-sm"
        >
          <p className="font-semibold text-destructive">Account blocked</p>
          <p className="mt-1 text-muted-foreground">
            This account has been blocked by an administrator, so you
            can&apos;t sign in or use PixelMart. Contact support if you think
            this is a mistake.
          </p>
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            minLength={6}
            required
          />
          <p className="text-xs text-muted-foreground">
            6+ characters with an uppercase and a lowercase letter.
          </p>
        </div>
        <Button type="submit" className="w-full" loading={pending}>
          Sign in
        </Button>
      </form>

      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        <span className="text-xs text-muted-foreground">or</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <SocialSignIn label="Continue with Google" />

      <p className="text-center text-sm text-muted-foreground">
        No account yet?{" "}
        <Link href="/signup" className="font-medium text-brand-text hover:underline">
          Create one
        </Link>
      </p>
    </div>
  );
}
