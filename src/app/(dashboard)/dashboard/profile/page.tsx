"use client";

import Image from "next/image";
import { useState } from "react";
import { Mail } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/page-header";
import { ErrorState } from "@/components/states/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useProfile, useUpdateProfile } from "@/lib/queries/users";
import { initialsOf } from "@/lib/utils";
import type { User } from "@/types/models";

/**
 * Shared profile page for buyer, seller and admin (ROUTE_MAP §7) — the
 * dashboard layout's session guard is the only gate. Name, email and the
 * profile image are display-only; phone and bio edit through
 * `PATCH /api/users/me` (allowlist `name, phone, bio, image` — the server
 * re-checks every value).
 */
export default function ProfilePage() {
  const profile = useProfile();

  if (profile.isLoading) return <Skeleton className="h-96 w-full" />;
  if (profile.error) return <ErrorState onRetry={() => void profile.refetch()} />;

  const user = profile.data?.user;
  if (!user) return <ErrorState onRetry={() => void profile.refetch()} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile"
        description="Your account details across PixelMart."
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <IdentityCard user={user} />
        <ProfileForm user={user} />
      </div>
    </div>
  );
}

/** Read-only identity: profile image, name, email. */
function IdentityCard({ user }: { user: User }) {
  return (
    <Card className="flex flex-col items-center gap-4 p-6 text-center">
      {user.image ? (
        <Image
          src={user.image}
          alt=""
          width={96}
          height={96}
          className="size-24 rounded-full object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="flex size-24 items-center justify-center rounded-full bg-muted font-display text-2xl font-semibold text-muted-foreground"
        >
          {initialsOf(user.name)}
        </span>
      )}
      <div className="space-y-1">
        <p className="font-display text-lg font-semibold">{user.name}</p>
        <p className="flex items-center justify-center gap-1.5 break-all text-sm text-muted-foreground">
          <Mail aria-hidden="true" className="size-3.5 shrink-0" />
          {user.email}
        </p>
      </div>
    </Card>
  );
}

/** Editable phone + bio (contract §6.3 — max 30 / 500 chars, server trims). */
function ProfileForm({ user }: { user: User }) {
  const update = useUpdateProfile();
  const savedPhone = user.phone ?? "";
  const savedBio = user.bio ?? "";
  const [phone, setPhone] = useState(savedPhone);
  const [bio, setBio] = useState(savedBio);

  const dirty = phone.trim() !== savedPhone.trim() || bio !== savedBio;

  return (
    <Card className="p-6">
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (!dirty) return;
          update.mutate(
            { phone: phone.trim(), bio },
            {
              onSuccess: () => toast.success("Profile updated."),
              onError: (error) =>
                toast.error(
                  error instanceof Error && error.message
                    ? error.message
                    : "Could not save your profile. Try again.",
                ),
            },
          );
        }}
      >
        <div>
          <Label htmlFor="phone">Phone</Label>
          <Input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            maxLength={30}
            placeholder="+880 1700 000000"
            className="mt-2"
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            Optional — up to 30 characters.
          </p>
        </div>
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <Label htmlFor="bio">Bio</Label>
            <span
              aria-hidden="true"
              className="text-xs text-muted-foreground"
            >
              {bio.length}/500
            </span>
          </div>
          <Textarea
            id="bio"
            name="bio"
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            maxLength={500}
            rows={4}
            placeholder="Tell buyers a little about yourself."
            className="mt-2"
          />
        </div>
        <Button type="submit" loading={update.isPending} disabled={!dirty}>
          Save changes
        </Button>
      </form>
    </Card>
  );
}
