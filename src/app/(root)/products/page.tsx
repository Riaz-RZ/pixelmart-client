import { Search } from "lucide-react";

import { EmptyState } from "@/components/states/empty-state";

/**
 * Catalog placeholder (Phase 0). The real page is a server component that
 * reads `searchParams` and queries `GET /api/products` (plan §10) — this
 * scaffold already echoes the `q` param to prove URL state round-trips.
 */
export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
        {query ? "Search" : "Explore"}
      </h1>
      {query ? (
        <p className="mt-2 text-sm text-muted-foreground">
          Results for <span className="font-medium text-foreground">“{query}”</span>
        </p>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          Browse the full catalog of premium digital assets.
        </p>
      )}

      <div className="mt-8 rounded-md border border-border bg-card">
        <EmptyState
          icon={Search}
          title="Filters, sorting and the product grid arrive in Phase 3"
          description="The URL contract (?q, ?category, ?minPrice, ?sort, ?page) is already specified — the server page will parse it and query the API."
        />
      </div>
    </div>
  );
}
