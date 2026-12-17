"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { SocialSignIn } from "@/components/auth/social-sign-in";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signUp } from "@/lib/auth-client";
import { getJwtToken } from "@/lib/jwt-token";

const PASSWORD_HINT = "6+ characters with an uppercase and a lowercase letter.";
/** Mirrors the server rule (plan §7.1); the server remains authoritative. */
const PASSWORD_PATTERN = "(?=.*[a-z])(?=.*[A-Z]).+";

/**
 * Sign-up (plan §7.5): `signUp.email({ name, email, password })` — there is
 * NO role field; the server forces `role: "buyer"` on every create
 * (plan §7.1 databaseHook). On success → toast → `/dashboard`.
 */
export default function SignupPage() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);

    setPending(true);
    const { error } = await signUp.email({
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
    });

    if (error) {
      setPending(false);
      toast.error(
        error.message ||
          "Account creation failed. Check your details and try again.",
      );
      return;
    }

    toast.success("Account created — welcome to PixelMart.");
    // Session cookie is set; warm the JWT and land on the buyer dashboard.
    await getJwtToken({ force: true }).catch(() => null);
    router.replace("/dashboard");
    // `pending` stays true — the page is navigating away.
  }

  return (
    <div className="space-y-5">
      <div className="space-y-1.5 text-center">
        <h1 className="font-display text-xl font-semibold">Create your account</h1>
        <p className="text-sm text-muted-foreground">
          Start browsing premium digital assets
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="name">Full name</Label>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            placeholder="Ada Lovelace"
            required
          />
        </div>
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
            autoComplete="new-password"
            placeholder="••••••••"
            minLength={6}
            pattern={PASSWORD_PATTERN}
            title={PASSWORD_HINT}
            required
          />
          <p className="text-xs text-muted-foreground">{PASSWORD_HINT}</p>
        </div>
        <Button type="submit" className="w-full" loading={pending}>
          Create account
        </Button>
      </form>

      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        <span className="text-xs text-muted-foreground">or</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <SocialSignIn label="Continue with Google" />

      <p className="text-center text-sm text-muted-foreground">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-brand-text hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
