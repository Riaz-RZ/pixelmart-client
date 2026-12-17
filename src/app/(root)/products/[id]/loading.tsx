import { Skeleton } from "@/components/ui/skeleton";

export default function ProductDetailLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Skeleton className="h-5 w-48" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="aspect-[16/10] w-full" />
        <div className="rounded-md border border-border p-6">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="mt-3 h-9 w-full" />
          <Skeleton className="mt-3 h-5 w-40" />
          <Skeleton className="mt-6 h-8 w-28" />
          <Skeleton className="mt-6 h-12 w-full" />
        </div>
      </div>
    </div>
  );
}
