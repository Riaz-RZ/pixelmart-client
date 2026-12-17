import { SkeletonGrid } from "@/components/states/skeleton-grid";
import { Skeleton } from "@/components/ui/skeleton";

/** Public segment loading — geometry mirrors the home/catalog layout. */
export default function RootLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <Skeleton className="h-4 w-44" />
      <Skeleton className="mt-5 h-12 w-full max-w-2xl" />
      <Skeleton className="mt-3 h-12 w-full max-w-lg" />
      <Skeleton className="mt-6 h-5 w-full max-w-xl" />
      <Skeleton className="mt-3 h-12 w-64" />

      <div className="mt-16 border-t border-border pt-10">
        <SkeletonGrid />
      </div>
    </div>
  );
}
