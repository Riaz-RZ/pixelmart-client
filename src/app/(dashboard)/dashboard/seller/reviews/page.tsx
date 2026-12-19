"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { PageHeader } from "@/components/dashboard/page-header";
import { RatingStars } from "@/components/product/rating-stars";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/format";
import { useSellerProducts, useSellerReviews } from "@/lib/queries/seller";
import { initialsOf } from "@/lib/utils";

/**
 * Seller reviews (ROUTE_MAP §7): read-only list of reviews on own products
 * with product + rating filters — sellers never edit or delete reviews
 * (contract §6.14: no mutation rights).
 */
export default function SellerReviewsPage() {
  const router = useRouter();
  const params = useSearchParams();
  const page = Number(params.get("page") ?? "1");
  const rawRating = Number(params.get("rating") ?? "0");
  const rating = rawRating >= 1 && rawRating <= 5 ? rawRating : undefined;
  const productId = params.get("productId") || undefined;

  const reviews = useSellerReviews({ page, rating, productId });
  const products = useSellerProducts({ limit: 50, sort: "newest" });
  const hasFilters = Boolean(productId || rating);

  function setParam(name: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(name, value);
    else next.delete(name);
    if (name !== "page") next.delete("page");
    router.push(
      `/dashboard/seller/reviews${next.toString() ? `?${next.toString()}` : ""}`,
    );
  }

  const data = reviews.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reviews"
        description="What buyers said about your products."
      />

      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="review-product" className="text-sm font-medium">
          Product
        </label>
        <select
          id="review-product"
          value={productId ?? ""}
          onChange={(event) => setParam("productId", event.target.value)}
          className="h-10 max-w-64 cursor-pointer rounded-sm border border-input bg-card px-3 text-sm"
        >
          <option value="">All products</option>
          {products.data?.products.map((product) => (
            <option key={product._id} value={product._id}>
              {product.name}
            </option>
          ))}
        </select>

        <label htmlFor="review-rating" className="text-sm font-medium">
          Rating
        </label>
        <select
          id="review-rating"
          value={rating ? String(rating) : ""}
          onChange={(event) => setParam("rating", event.target.value)}
          className="h-10 cursor-pointer rounded-sm border border-input bg-card px-3 text-sm"
        >
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((stars) => (
            <option key={stars} value={String(stars)}>
              {stars} {stars === 1 ? "star" : "stars"}
            </option>
          ))}
        </select>
      </div>

      {reviews.isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-28 w-full" />
          ))}
        </div>
      ) : reviews.error ? (
        <ErrorState onRetry={() => void reviews.refetch()} />
      ) : (data?.reviews.length ?? 0) === 0 ? (
        <Card>
          <EmptyState
            title={hasFilters ? "No reviews match these filters" : "No reviews yet"}
            description={
              hasFilters
                ? "Try a different product or rating."
                : "Reviews on your products will appear here after buyers rate them."
            }
          />
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {data?.reviews.map((review) => (
              <Card key={review._id} className="p-4">
                <div className="flex items-start gap-3">
                  {review.buyerImage ? (
                    <Image
                      src={review.buyerImage}
                      alt=""
                      width={36}
                      height={36}
                      className="size-9 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground"
                    >
                      {initialsOf(review.buyerName ?? "?")}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <p className="text-sm font-semibold">
                        {review.buyerName ?? "Anonymous"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(review.createdAt)}
                      </p>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <RatingStars avg={review.rating} />
                      <Link
                        href={`/products/${review.productId}`}
                        className="truncate text-xs text-brand-text hover:underline"
                      >
                        on {review.productTitle}
                      </Link>
                      {review.status === "removed" ? (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                          Removed by moderation
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                      {review.comment}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {data && data.pagination.totalPages > 1 ? (
            <nav aria-label="Review pages" className="flex items-center justify-between">
              <Button
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setParam("page", String(Math.max(1, page - 1)))}
              >
                Previous
              </Button>
              <p className="text-sm text-muted-foreground">
                Page {data.pagination.page} of {data.pagination.totalPages}
              </p>
              <Button
                variant="secondary"
                disabled={page >= data.pagination.totalPages}
                onClick={() => setParam("page", String(page + 1))}
              >
                Next
              </Button>
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
