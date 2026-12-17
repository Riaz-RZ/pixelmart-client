import { SkeletonGrid } from "@/components/states/skeleton-grid";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Public segment loading — mirrors the home above-the-fold geometry
 * (hero + category chips + first section heading + 6-card grid) at the
 * real type sizes, so the swap to content causes no layout shift
 * (DESIGN_SYSTEM §10).
 */
export default function RootLoading() {
  return (
    <div>
      <div className="mx-auto max-w-7xl px-4 pb-10 pt-16 sm:px-6 md:pt-24 lg:px-8">
        <Skeleton className="h-4 w-44" />
        <Skeleton className="mt-5 h-11 w-full max-w-2xl sm:h-12 md:h-16" />
        <Skeleton className="mt-3 h-11 w-full max-w-lg sm:h-12 md:h-16" />
        <Skeleton className="mt-6 h-5 w-full max-w-xl" />
        <div className="mt-8 flex gap-3">
          <Skeleton className="h-12 w-44" />
          <Skeleton className="h-12 w-32" />
        </div>

        <ul className="flex flex-wrap gap-2 pt-8" aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i}>
              <Skeleton className="h-11 w-32 rounded-full" />
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="mt-2 h-5 w-80 max-w-full" />
          <div className="mt-6">
            <SkeletonGrid count={6} />
          </div>
        </div>
      </div>
    </div>
  );
}
