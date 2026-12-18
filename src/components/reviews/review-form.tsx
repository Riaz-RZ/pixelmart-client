"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/lib/auth-client";
import { useCreateReview } from "@/lib/queries/reviews";

export function ReviewForm({ productId }: { productId: string }) {
  const router = useRouter();
  const { data: session } = useSession();
  const create = useCreateReview();
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [comment, setComment] = useState("");

  if (session?.user.role !== "buyer") return null;

  return (
    <form
      className="mt-6 rounded-md border border-border bg-card p-5"
      onSubmit={(event) => {
        event.preventDefault();
        create.mutate(
          { productId, rating, comment },
          {
            onSuccess: () => {
              setComment("");
              toast.success("Review submitted.");
              // Land on the dashboard page that lists your reviews.
              router.push("/dashboard/reviews");
            },
            onError: () => toast.error("Could not submit your review."),
          },
        );
      }}
    >
      <h3 className="font-display text-lg font-semibold">Write a review</h3>
      <div className="mt-4">
        <Label htmlFor={`review-rating-${productId}`}>Rating</Label>
        <select
          id={`review-rating-${productId}`}
          value={rating}
          onChange={(event) => setRating(Number(event.target.value) as 1 | 2 | 3 | 4 | 5)}
          className="mt-2 h-11 w-full rounded-sm border border-input bg-input px-3"
        >
          {[5, 4, 3, 2, 1].map((value) => (
            <option key={value} value={value}>{value} stars</option>
          ))}
        </select>
      </div>
      <div className="mt-4">
        <Label htmlFor={`review-comment-${productId}`}>Comment</Label>
        <Textarea
          id={`review-comment-${productId}`}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          minLength={2}
          maxLength={1000}
          required
          className="mt-2"
        />
      </div>
      {create.error ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          The review could not be submitted. You may need to have purchased this product.
        </p>
      ) : null}
      <Button
        type="submit"
        className="mt-4"
        loading={create.isPending}
        disabled={comment.trim().length < 2}
      >
        Submit review
      </Button>
    </form>
  );
}
