"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminReviews,
  useRemoveAdminReview,
  useRestoreAdminReview,
} from "@/lib/queries/admin";

export default function AdminReviewsPage() {
  const router = useRouter();
  const params = useSearchParams();
  const page = Number(params.get("page") ?? "1");
  const status = params.get("status") === "removed" ? "removed" as const : params.get("status") === "active" ? "active" as const : undefined;
  const reviews = useAdminReviews({ status, page });
  const remove = useRemoveAdminReview();
  const restore = useRestoreAdminReview();
  const [reason, setReason] = useState("");

  function setStatus(value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set("status", value); else next.delete("status");
    next.delete("page");
    router.push(`/dashboard/admin/reviews${next.toString() ? `?${next.toString()}` : ""}`);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Reviews" description="Moderate buyer reviews with a required reason." />
      <select value={status ?? ""} onChange={(event) => setStatus(event.target.value)} className="h-10 rounded-sm border border-input bg-card px-3 text-sm">
        <option value="">All reviews</option><option value="active">Active</option><option value="removed">Removed</option>
      </select>
      {reviews.isLoading ? <div className="space-y-3">{[1,2,3].map((item)=><Skeleton key={item} className="h-28 w-full" />)}</div> : reviews.error ? <ErrorState onRetry={() => void reviews.refetch()} /> : (reviews.data?.reviews.length ?? 0) === 0 ? <Card><EmptyState title="No reviews found" description="Change the review status filter." /></Card> : (
        <div className="space-y-3">
          {reviews.data?.reviews.map((review) => (
            <Card key={review._id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div><p className="font-display font-semibold">{review.productTitle}</p><p className="mt-1 text-sm text-muted-foreground">{review.buyerName} · {review.rating}/5</p><p className="mt-3 text-sm">{review.comment}</p>{review.removalReason ? <p className="mt-2 text-sm text-destructive">{review.removalReason}</p> : null}</div>
                {review.status === "active" ? (
                  <Dialog>
                    <DialogTrigger asChild><Button variant="destructive" size="sm">Remove</Button></DialogTrigger>
                    <DialogContent>
                      <DialogHeader><DialogTitle>Remove review</DialogTitle><DialogDescription>Provide a reason for moderation.</DialogDescription></DialogHeader>
                      <Textarea value={reason} onChange={(event) => setReason(event.target.value)} minLength={5} maxLength={500} className="mt-4" />
                      <div className="mt-5 flex justify-end gap-2"><DialogClose asChild><Button variant="secondary">Cancel</Button></DialogClose><Button variant="destructive" loading={remove.isPending} disabled={reason.trim().length < 5} onClick={() => remove.mutate({ id: review._id, reason }, { onSuccess: () => toast.success("Review removed."), onError: (error) => toast.error(error.message) })}>Remove review</Button></div>
                    </DialogContent>
                  </Dialog>
                ) : (
                  <Button size="sm" variant="secondary" loading={restore.isPending} onClick={() => restore.mutate(review._id, { onSuccess: () => toast.success("Review restored."), onError: (error) => toast.error(error.message) })}>Restore</Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
