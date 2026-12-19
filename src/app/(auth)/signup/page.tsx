"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { toast } from "sonner";

import { SocialSignIn } from "@/components/auth/social-sign-in";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signUp } from "@/lib/auth-client";
import { getJwtToken } from "@/lib/jwt-token";
import { uploadImage, validateImageFile } from "@/lib/upload";

const PASSWORD_HINT = "6+ characters with an uppercase and a lowercase letter.";
/** Mirrors the server rule (plan §7.1); the server remains authoritative. */
const PASSWORD_PATTERN = "(?=.*[a-z])(?=.*[A-Z]).+";

/**
 * Sign-up (plan §7.5): `signUp.email({ name, email, password, image? })` — there is
 * NO role field; the server forces `role: "buyer"` on every create
 * (plan §7.1 databaseHook). An optional profile photo uploads to ImgBB first
 * and rides along as `user.image` (server reads it for reviews/sellers/admin).
 * On success → toast → `/dashboard`.
 */
export default function SignupPage() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  // Optional profile photo: kept in a ref alongside state so the object URL
  // can be revoked on replace/remove/unmount without stale closures.
  const fileRef = useRef<HTMLInputElement>(null);
  const photoRef = useRef<{ file: File; url: string } | null>(null);
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);

  useEffect(
    () => () => {
      if (photoRef.current) URL.revokeObjectURL(photoRef.current.url);
    },
    [],
  );

  function adoptPhoto(next: { file: File; url: string } | null) {
    if (photoRef.current) URL.revokeObjectURL(photoRef.current.url);
    photoRef.current = next;
    setPhoto(next);
  }

  function onPickPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const problem = validateImageFile(file);
    if (problem) {
      event.target.value = "";
      toast.error(problem);
      return;
    }
    adoptPhoto({ file, url: URL.createObjectURL(file) });
  }

  function onRemovePhoto() {
    adoptPhoto(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);

    setPending(true);

    // Photo first: if ImgBB fails no account is created yet, so the user can
    // simply retry (or Remove) without ending up half-signed-up.
    let image: string | undefined;
    if (photo) {
      try {
        image = await uploadImage(photo.file);
      } catch (err) {
        setPending(false);
        toast.error(
          err instanceof Error
            ? err.message
            : "Photo upload failed. Remove it or try again.",
        );
        return;
      }
    }

    const { error } = await signUp.email({
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
      ...(image ? { image } : {}),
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
        <div className="space-y-1.5">
          <Label htmlFor="avatar">Profile photo</Label>
          <div className="flex items-center gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-muted-foreground">
              {photo ? (
                <Image
                  src={photo.url}
                  alt="Selected profile photo"
                  width={48}
                  height={48}
                  className="size-full object-cover"
                />
              ) : (
                <Camera aria-hidden="true" className="size-5" />
              )}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileRef}
                  id="avatar"
                  name="avatar"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={onPickPhoto}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileRef.current?.click()}
                >
                  {photo ? "Change photo" : "Choose photo"}
                </Button>
                {photo ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onRemovePhoto}
                  >
                    Remove
                  </Button>
                ) : null}
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Optional — PNG, JPG or WebP, up to 5 MB.
              </p>
            </div>
          </div>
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
