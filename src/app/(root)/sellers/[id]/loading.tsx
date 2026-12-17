import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonGrid } from "@/components/states/skeleton-grid";

export default function SellerStoreLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center gap-4 rounded-md border border-border p-6">
        <Skeleton className="size-20 rounded-full" />
        <div className="flex-1">
          <Skeleton className="h-8 w-64 max-w-full" />
          <Skeleton className="mt-3 h-5 w-96 max-w-full" />
        </div>
      </div>
      <Skeleton className="mt-8 h-8 w-48" />
      <div className="mt-5">
        <SkeletonGrid count={8} />
      </div>
    </div>
  );
}
