"use client";

import { useState } from "react";
import { toast } from "sonner";

import { signIn } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";

/** Google "G" mark — lucide has no brand icons. */
function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.86-.08-1.69-.22-2.49H12v4.71h6.46a5.52 5.52 0 0 1-2.39 3.62v3h3.86c2.26-2.08 3.59-5.15 3.59-8.84Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.86-3c-1.07.72-2.45 1.15-4.08 1.15-3.13 0-5.78-2.11-6.73-4.96H1.28v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28a7.2 7.2 0 0 1 0-4.56V6.63H1.28a12 12 0 0 0 0 10.74l3.99-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.6 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.63l3.99 3.09C6.22 6.88 8.87 4.77 12 4.77Z"
      />
    </svg>
  );
}

/**
 * Google social sign-in button — shared by login and signup (plan §7.5).
 * On success the browser leaves for Google and returns at `/auth/callback`.
 */
export function SocialSignIn({ label }: { label: string }) {
  const [pending, setPending] = useState(false);

  async function onClick() {
    setPending(true);
    const { error } = await signIn.social({
      provider: "google",
      callbackURL: "/auth/callback",
    });
    if (error) {
      setPending(false);
      toast.error(
        error.message ||
          "Google sign-in is unavailable right now. Try again in a moment.",
      );
    }
    // On success the browser navigates away — pending stays until then.
  }

  return (
    <Button
      type="button"
      variant="outline"
      className="w-full"
      loading={pending}
      onClick={onClick}
    >
      <GoogleIcon />
      {label}
    </Button>
  );
}
