import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonGrid } from "@/components/states/skeleton-grid";

export default function ProductsLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="mt-3 h-5 w-96 max-w-full" />
      <div className="mt-8 flex gap-3">
        <Skeleton className="h-11 flex-1" />
        <Skeleton className="h-11 w-32" />
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <Skeleton className="hidden h-96 lg:block" />
        <SkeletonGrid count={8} />
      </div>
    </div>
  );
}
