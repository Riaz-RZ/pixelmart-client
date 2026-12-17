import { Skeleton } from "@/components/ui/skeleton";

export default function PaymentLoading() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="rounded-md border border-border p-8">
        <Skeleton className="mx-auto size-12 rounded-full" />
        <Skeleton className="mx-auto mt-4 h-9 w-64 max-w-full" />
        <Skeleton className="mx-auto mt-3 h-5 w-80 max-w-full" />
      </div>
    </div>
  );
}
