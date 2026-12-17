import Image from "next/image";
import Link from "next/link";

import { RatingStars } from "@/components/product/rating-stars";
import { formatDate } from "@/lib/format";
import { initialsOf } from "@/lib/utils";
import type { Review } from "@/types/models";

/**
 * ReviewCard (DESIGN_SYSTEM §5.1): avatar + name + stars + date → body,
 * with a link back to the reviewed product. No hover lift (static card).
 * Expects the public projection — `buyerId`/`orderId` are never present.
 */
export function ReviewCard({ review }: { review: Review }) {
  return (
    <article className="flex h-full flex-col gap-3 rounded-[--radius-md] border border-border bg-card p-4">
      <header className="flex items-center gap-3">
        {review.buyerImage ? (
          <Image
            src={review.buyerImage}
            alt=""
            width={36}
            height={36}
            className="size-9 rounded-full object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-9 items-center justify-center rounded-full bg-surface-3 font-display text-xs font-semibold text-muted-foreground"
          >
            {initialsOf(review.buyerName)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{review.buyerName}</p>
          <time
            dateTime={review.createdAt}
            className="block text-xs text-muted-foreground"
          >
            {formatDate(review.createdAt)}
          </time>
        </div>
        <RatingStars avg={review.rating} className="shrink-0" />
      </header>

      <p className="text-sm text-muted-foreground">{review.comment}</p>

      <Link
        href={`/products/${review.productId}`}
        className="mt-auto self-start text-xs font-medium text-brand-text hover:underline focus-visible:outline-2 focus-visible:outline-ring"
      >
        on {review.productTitle}
      </Link>
    </article>
  );
}
