import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Pagination } from "@/types/api";

export function PaginationBar({
  pagination,
  searchParams,
  basePath = "/products",
}: {
  pagination: Pagination;
  searchParams: URLSearchParams;
  basePath?: string;
}) {
  if (pagination.totalPages <= 1) return null;

  function pageHref(page: number) {
    const next = new URLSearchParams(searchParams.toString());
    if (page <= 1) next.delete("page");
    else next.set("page", String(page));
    return `${basePath}${next.toString() ? `?${next.toString()}` : ""}`;
  }

  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-between">
      {pagination.page <= 1 ? (
        <span aria-disabled="true" className={cn(buttonVariants({ variant: "secondary" }), "pointer-events-none opacity-50")}>
          Previous
        </span>
      ) : (
        <Link
          href={pageHref(pagination.page - 1)}
          aria-label="Previous page"
          className={buttonVariants({ variant: "secondary" })}
        >
          Previous
        </Link>
      )}
      <p className="text-sm text-muted-foreground">
        Page {pagination.page} of {pagination.totalPages}
      </p>
      {pagination.page >= pagination.totalPages ? (
        <span aria-disabled="true" className={cn(buttonVariants({ variant: "secondary" }), "pointer-events-none opacity-50")}>
          Next
        </span>
      ) : (
        <Link
          href={pageHref(pagination.page + 1)}
          aria-label="Next page"
          className={buttonVariants({ variant: "secondary" })}
        >
          Next
        </Link>
      )}
    </nav>
  );
}
