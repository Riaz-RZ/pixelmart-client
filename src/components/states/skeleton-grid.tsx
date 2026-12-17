import { Skeleton } from "@/components/ui/skeleton";

/**
 * Grid of card skeletons matching ProductCard geometry (4:3 image + text
 * block) — zero layout shift when real content lands (DESIGN_SYSTEM §10).
 */
export function SkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <div
      aria-hidden="true"
      className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="aspect-[4/3] w-full" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <div className="flex justify-between pt-1">
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-4 w-14" />
          </div>
        </div>
      ))}
    </div>
  );
}
