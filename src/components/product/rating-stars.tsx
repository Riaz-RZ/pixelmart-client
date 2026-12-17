import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Star rating (DESIGN_SYSTEM §5.1): 16px gold fill, optional count.
 * Never color-alone — the sr-only label states the numeric rating.
 */
export function RatingStars({
  avg,
  count,
  size = 16,
  className,
}: {
  avg: number;
  /** Review count — omit where the projection doesn't carry it. */
  count?: number;
  size?: number;
  className?: string;
}) {
  const filled = Math.round(avg);

  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span className="flex" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            style={{ width: size, height: size }}
            className={cn(
              star <= filled ? "fill-brand text-brand" : "text-muted-foreground/30",
            )}
            strokeWidth={1.75}
          />
        ))}
      </span>
      <span className="sr-only">
        Rated {avg} out of 5
        {count !== undefined ? ` (${count} reviews)` : ""}
      </span>
      {count !== undefined ? (
        <span className="text-xs tabular-nums text-muted-foreground">({count})</span>
      ) : null}
    </span>
  );
}
