"use client";

import { useState } from "react";
import { toast } from "sonner";

import { RatingStars } from "@/components/product/rating-stars";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useDeleteReview, useMyReviews, useUpdateReview } from "@/lib/queries/reviews";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import type { Review } from "@/types/models";

function EditReviewDialog({ review }: { review: Review }) {
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(review.rating);
  const [comment, setComment] = useState(review.comment);
  const update = useUpdateReview();

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">Edit</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit review</DialogTitle>
          <DialogDescription>Update your rating and comment.</DialogDescription>
        </DialogHeader>
        <form
          className="mt-5 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
          }}
        >
          <div>
            <Label htmlFor={`rating-${review._id}`}>Rating</Label>
            <select
              id={`rating-${review._id}`}
              value={rating}
              onChange={(event) => setRating(Number(event.target.value) as 1 | 2 | 3 | 4 | 5)}
              className="mt-2 h-11 w-full rounded-sm border border-input bg-input px-3"
            >
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>{value} stars</option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor={`comment-${review._id}`}>Comment</Label>
            <Textarea
              id={`comment-${review._id}`}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              minLength={2}
              maxLength={1000}
              className="mt-2"
            />
          </div>
          <div className="flex justify-end gap-3">
            <DialogClose asChild>
              <Button type="button" variant="secondary">Cancel</Button>
            </DialogClose>
            <Button
              type="button"
              loading={update.isPending}
              onClick={() =>
                update.mutate(
                  { id: review._id, input: { rating, comment } },
                  {
                    onSuccess: () => toast.success("Review updated."),
                    onError: () => toast.error("Could not update the review."),
                  },
                )
              }
              disabled={comment.trim().length < 2}
            >
              Save
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteReviewDialog({ review }: { review: Review }) {
  const deleteReview = useDeleteReview();

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="destructive" size="sm">Delete</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete review?</DialogTitle>
          <DialogDescription>
            This removes your review for {review.productTitle}.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-6 flex justify-end gap-3">
          <DialogClose asChild>
            <Button variant="secondary">Cancel</Button>
          </DialogClose>
          <Button
            variant="destructive"
            loading={deleteReview.isPending}
            onClick={() =>
              deleteReview.mutate(review._id, {
                onSuccess: () => toast.success("Review deleted."),
                onError: () => toast.error("Could not delete the review."),
              })
            }
          >
            Delete review
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ReviewManager() {
  const reviews = useMyReviews();

  if (reviews.isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2].map((item) => (
          <Skeleton key={item} className="h-36 w-full" />
        ))}
      </div>
    );
  }
  if (reviews.error) return <ErrorState onRetry={() => void reviews.refetch()} />;

  const rows = reviews.data?.reviews ?? [];
  if (rows.length === 0) {
    return (
      <div className="rounded-md border border-border bg-card">
        <EmptyState
          title="No reviews yet"
          description="Reviews appear here after you purchase and review a product."
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {rows.map((review) => (
        <article key={review._id} className="rounded-md border border-border bg-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold">{review.productTitle}</h2>
              <RatingStars avg={review.rating} count={1} className="mt-2" />
            </div>
            <div className="flex gap-2">
              <EditReviewDialog review={review} />
              <DeleteReviewDialog review={review} />
            </div>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">{review.comment}</p>
        </article>
      ))}
    </div>
  );
}
