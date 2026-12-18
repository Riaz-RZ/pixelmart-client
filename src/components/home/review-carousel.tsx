import { ReviewCard } from "@/components/reviews/review-card";
import type { Review } from "@/types/models";

/**
 * Auto-scrolling review marquee for the home page (CSS-only, no deps).
 *
 * - The set is rendered twice so the `review-marquee` keyframes can slide by
 *   exactly one set width for a seamless infinite loop.
 * - Hovering anywhere in the section pauses the animation
 *   (`group-hover:[animation-play-state:paused]`) and lifts the card under
 *   the cursor.
 * - `prefers-reduced-motion` is handled globally in globals.css.
 */
export function ReviewCarousel({ reviews }: { reviews: Review[] }) {
  function renderSet(hidden: boolean) {
    return (
      <div className="flex gap-6" aria-hidden={hidden || undefined}>
        {reviews.map((review) => (
          <div
            key={review._id}
            className="w-[min(78vw,24rem)] shrink-0 rounded-[--radius-md] transition-transform duration-300 ease-out hover:-translate-y-1 hover:shadow-lg"
          >
            <ReviewCard review={review} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="group relative overflow-hidden py-4 [-webkit-mask-image:linear-gradient(to_right,transparent,#000_5%,#000_95%,transparent)] [mask-image:linear-gradient(to_right,transparent,#000_5%,#000_95%,transparent)]">
      <div className="flex w-max gap-6 animate-[review-marquee_40s_linear_infinite] group-hover:[animation-play-state:paused]">
        {renderSet(false)}
        {renderSet(true)}
      </div>
    </div>
  );
}
