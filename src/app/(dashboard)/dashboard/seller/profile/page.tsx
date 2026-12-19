"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Store } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/page-header";
import { ErrorState } from "@/components/states/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateSellerProfile } from "@/lib/queries/seller";
import { useProfile } from "@/lib/queries/users";
import { uploadImage, validateImageFile } from "@/lib/upload";
import type { User } from "@/types/models";

/**
 * Store profile (ROUTE_MAP §7): the seller-facing store settings form —
 * `PATCH /api/seller/profile` accepts `storeName, storeDescription, phone,
 * bio, image`; a storeName change backfills `sellerName` on the seller's
 * products server-side. Reads come from `GET /api/users/me` (contract §6.3).
 */
export default function StoreProfilePage() {
  const profile = useProfile();

  if (profile.isLoading) return <Skeleton className="h-96 w-full" />;
  if (profile.error) return <ErrorState onRetry={() => void profile.refetch()} />;

  const user = profile.data?.user;
  if (!user) return <ErrorState onRetry={() => void profile.refetch()} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Store profile"
        description="How your store appears to buyers."
      />
      <StoreEditor user={user} />
    </div>
  );
}

function StoreEditor({ user }: { user: User }) {
  const update = useUpdateSellerProfile();

  const saved = {
    storeName: user.storeName ?? "",
    storeDescription: user.storeDescription ?? "",
    phone: user.phone ?? "",
    bio: user.bio ?? "",
    image: user.image ?? "",
  };
  const [storeName, setStoreName] = useState(saved.storeName);
  const [storeDescription, setStoreDescription] = useState(saved.storeDescription);
  const [phone, setPhone] = useState(saved.phone);
  const [bio, setBio] = useState(saved.bio);

  // Pending store image: ref + state so the object URL is revoked on
  // replace/remove/unmount (same pattern as the signup photo picker).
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

  const name = storeName.trim();
  const description = storeDescription.trim();
  const nameValid = name.length >= 3 && name.length <= 80;
  const descriptionValid = description.length >= 10 && description.length <= 1000;
  const dirty =
    name !== saved.storeName ||
    description !== saved.storeDescription ||
    phone.trim() !== saved.phone ||
    bio !== saved.bio ||
    photo !== null;
  // Covers the whole save: image upload (pre-mutation) + the PATCH itself.
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dirty || !nameValid || !descriptionValid || saving) return;
    setSaving(true);

    // Store image uploads first — a failed upload never half-saves the form.
    let image: string | undefined;
    if (photo) {
      try {
        image = await uploadImage(photo.file);
      } catch (err) {
        setSaving(false);
        toast.error(
          err instanceof Error
            ? err.message
            : "Image upload failed. Remove it or try again.",
        );
        return;
      }
    }

    const patch: Record<string, string> = {};
    if (name !== saved.storeName) patch.storeName = name;
    if (description !== saved.storeDescription) patch.storeDescription = description;
    if (phone.trim() !== saved.phone) patch.phone = phone.trim();
    if (bio !== saved.bio) patch.bio = bio;
    if (image) patch.image = image;
    if (Object.keys(patch).length === 0) {
      setSaving(false);
      return;
    }

    update.mutate(patch, {
      onSuccess: () => {
        setSaving(false);
        toast.success("Store profile updated.");
        adoptPhoto(null);
        if (fileRef.current) fileRef.current.value = "";
      },
      onError: (error) => {
        setSaving(false);
        toast.error(
          error instanceof Error && error.message
            ? error.message
            : "Could not save your store profile. Try again.",
        );
      },
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
      <Card className="flex flex-col items-center gap-4 p-6 text-center">
        {saved.image ? (
          <Image
            src={saved.image}
            alt=""
            width={96}
            height={96}
            className="size-24 rounded-full object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-24 items-center justify-center rounded-full bg-muted text-muted-foreground"
          >
            <Store className="size-8" />
          </span>
        )}
        <div className="space-y-1">
          <p className="font-display text-lg font-semibold">
            {saved.storeName || "Your store"}
          </p>
          <p className="line-clamp-3 text-sm text-muted-foreground">
            {saved.storeDescription ||
              "Add a store description so buyers know what you sell."}
          </p>
        </div>
      </Card>

      <Card className="p-6">
        <form className="space-y-5" onSubmit={onSubmit}>
          <div>
            <Label htmlFor="store-name">Store name</Label>
            <Input
              id="store-name"
              name="storeName"
              value={storeName}
              onChange={(event) => setStoreName(event.target.value)}
              minLength={3}
              maxLength={80}
              required
              placeholder="Your studio"
              className="mt-2"
            />
            <p className="mt-1.5 text-xs text-muted-foreground">
              Changing the store name updates it across your products.
            </p>
          </div>

          <div>
            <Label htmlFor="store-description">Store description</Label>
            <Textarea
              id="store-description"
              name="storeDescription"
              value={storeDescription}
              onChange={(event) => setStoreDescription(event.target.value)}
              minLength={10}
              maxLength={1000}
              rows={4}
              required
              placeholder="What you sell and who it is for."
              className="mt-2"
            />
          </div>

          <div>
            <Label htmlFor="store-phone">Phone</Label>
            <Input
              id="store-phone"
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
              <Label htmlFor="store-bio">Bio</Label>
              <span aria-hidden="true" className="text-xs text-muted-foreground">
                {bio.length}/500
              </span>
            </div>
            <Textarea
              id="store-bio"
              name="bio"
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              maxLength={500}
              rows={3}
              placeholder="A short line about you."
              className="mt-2"
            />
          </div>

          <div>
            <Label htmlFor="store-image">Store image</Label>
            <div className="mt-2 flex items-center gap-3">
              <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-muted-foreground">
                {photo ? (
                  <Image
                    src={photo.url}
                    alt="Selected store image"
                    width={48}
                    height={48}
                    className="size-full object-cover"
                  />
                ) : (
                  <Store aria-hidden="true" className="size-5" />
                )}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileRef}
                    id="store-image"
                    name="image"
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
                    {photo ? "Change image" : "Choose image"}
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

          <Button
            type="submit"
            loading={saving}
            disabled={!dirty || !nameValid || !descriptionValid || saving}
          >
            Save changes
          </Button>
        </form>
      </Card>
    </div>
  );
}
