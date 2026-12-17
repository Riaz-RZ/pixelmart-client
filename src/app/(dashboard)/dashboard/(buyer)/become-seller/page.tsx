"use client";

import { useState } from "react";
import { CheckCircle2, Clock3, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { RoleGuard } from "@/lib/guards";
import {
  useSellerApplication,
  useSubmitSellerApplication,
} from "@/lib/queries/users";

function ApplicationForm() {
  const submit = useSubmitSellerApplication();
  const [storeName, setStoreName] = useState("");
  const [storeDescription, setStoreDescription] = useState("");
  const [website, setWebsite] = useState("");
  const [motivation, setMotivation] = useState("");

  return (
    <Card className="p-6">
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          submit.mutate(
            {
              storeName,
              storeDescription,
              website: website.trim() || undefined,
              motivation: motivation.trim() || undefined,
            },
            {
              onSuccess: () => toast.success("Seller application submitted."),
              onError: () => toast.error("Could not submit your application."),
            },
          );
        }}
      >
        <div>
          <Label htmlFor="store-name">Store name</Label>
          <Input
            id="store-name"
            value={storeName}
            onChange={(event) => setStoreName(event.target.value)}
            minLength={3}
            maxLength={80}
            required
            className="mt-2"
          />
        </div>
        <div>
          <Label htmlFor="store-description">Store description</Label>
          <Textarea
            id="store-description"
            value={storeDescription}
            onChange={(event) => setStoreDescription(event.target.value)}
            minLength={10}
            maxLength={1000}
            required
            className="mt-2"
          />
        </div>
        <div>
          <Label htmlFor="website">Website (optional)</Label>
          <Input
            id="website"
            type="url"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
            placeholder="https://example.com"
            className="mt-2"
          />
        </div>
        <div>
          <Label htmlFor="motivation">Motivation (optional)</Label>
          <Textarea
            id="motivation"
            value={motivation}
            onChange={(event) => setMotivation(event.target.value)}
            maxLength={1000}
            className="mt-2"
          />
        </div>
        {submit.error ? (
          <p role="alert" className="text-sm text-destructive">
            The application could not be submitted. Check the fields and try again.
          </p>
        ) : null}
        <Button
          type="submit"
          loading={submit.isPending}
          disabled={storeName.trim().length < 3 || storeDescription.trim().length < 10}
        >
          Submit application
        </Button>
      </form>
    </Card>
  );
}

export default function BecomeSellerPage() {
  return (
    <RoleGuard capability="purchase">
      <SellerApplication />
    </RoleGuard>
  );
}

function SellerApplication() {
  const application = useSellerApplication(true);

  if (application.isLoading) return <Skeleton className="h-96 w-full" />;
  if (application.error) return <ErrorState onRetry={() => void application.refetch()} />;

  const current = application.data?.application;
  if (current?.status === "pending") {
    return (
      <div className="space-y-6">
        <PageHeader title="Become a seller" description="Your application status." />
        <Card className="p-6">
          <EmptyState
            icon={Clock3}
            title="Application pending"
            description={`We are reviewing ${current.storeName}. Check back after an administrator reviews it.`}
          />
        </Card>
      </div>
    );
  }
  if (current?.status === "approved") {
    return (
      <div className="space-y-6">
        <PageHeader title="Become a seller" description="Your application was approved." />
        <Card className="p-6">
          <EmptyState
            icon={CheckCircle2}
            title="Seller account approved"
            description="Your seller permissions are active."
            action={
              <Button asChild>
                <a href="/dashboard/seller">Open seller dashboard</a>
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Become a seller"
        description={
          current?.status === "rejected"
            ? `Your previous application was rejected: ${current.rejectionReason ?? "No reason provided."}`
            : "Apply to open your own store on PixelMart."
        }
      />
      {current?.status === "rejected" ? (
        <Card className="p-4 text-sm">
          <span className="inline-flex items-center gap-2">
            <RotateCcw aria-hidden="true" className="size-4" />
            You may submit a revised application.
          </span>
        </Card>
      ) : null}
      <ApplicationForm />
    </div>
  );
}
