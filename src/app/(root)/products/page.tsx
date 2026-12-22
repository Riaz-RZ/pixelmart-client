import { Suspense } from "react";
import { redirect } from "next/navigation";

import { Search } from "lucide-react";

import { CatalogToolbar } from "@/components/catalog/catalog-toolbar";
import { FilterPanel } from "@/components/catalog/filter-panel";
import { PaginationBar } from "@/components/catalog/pagination-bar";
import { StaggerItem } from "@/components/motion/stagger";
import { ProductCard } from "@/components/product/product-card";
import { ProductGrid } from "@/components/product/product-grid";
import { EmptyState } from "@/components/states/empty-state";
import { apiServer } from "@/lib/api-server";
import type { Pagination } from "@/types/api";
import type { ProductSummary } from "@/types/models";

type CatalogData = {
  products: ProductSummary[];
  pagination: Pagination;
};

function singleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const apiParams = new URLSearchParams();
  ["q", "category", "minPrice", "maxPrice", "minRating", "software", "sort", "page"].forEach(
    (name) => {
      const value = singleParam(params[name]);
      if (value) apiParams.set(name, value);
    },
  );
  apiParams.set("limit", "12");

  const data = await apiServer<CatalogData>(
    `/api/products?${apiParams.toString()}`,
  );
  const requestedPage = Number(singleParam(params.page) ?? "1");
  // Clamp an out-of-range page back to a valid URL. An empty result set has
  // totalPages === 0, so the threshold must be at least 1 — otherwise a
  // normal page-1 request (every search with no matches) would redirect to
  // the URL it is already on and blank the page before the empty state can
  // render.
  if (
    Number.isInteger(requestedPage) &&
    requestedPage > Math.max(data.pagination.totalPages, 1)
  ) {
    const safeParams = new URLSearchParams(apiParams.toString());
    safeParams.delete("page");
    safeParams.delete("limit");
    redirect(`/products${safeParams.toString() ? `?${safeParams.toString()}` : ""}`);
  }
  const query = singleParam(params.q)?.trim();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header>
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {query ? "Search results" : "Explore"}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {query
            ? `Results for “${query}”`
            : "Browse premium digital assets for your next project."}
        </p>
      </header>

      <div className="mt-8">
        <Suspense fallback={<div className="h-24" aria-hidden="true" />}>
          <CatalogToolbar
            key={query ?? ""}
            total={data.pagination.total}
            initialSearch={query ?? ""}
          />
        </Suspense>
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside
          aria-label="Catalog filters"
          className="hidden rounded-md border border-border bg-card p-5 lg:block"
        >
          <Suspense fallback={<div className="h-96" aria-hidden="true" />}>
            <FilterPanel />
          </Suspense>
        </aside>

        <section aria-label="Product results" aria-live="polite">
          {data.products.length === 0 ? (
            <div className="rounded-md border border-border bg-card">
              <EmptyState
                icon={Search}
                title="No products found"
                description="Try clearing filters or searching with a broader term."
              />
            </div>
          ) : (
            // key: remount the stagger on any query change — otherwise the
            // reused Stagger instance (whileInView once:true) leaves newly
            // mounted cards stuck at opacity:0 after client-side pagination.
            <ProductGrid key={apiParams.toString()}>
              {data.products.map((product) => (
                <StaggerItem key={product._id} className="h-full">
                  <ProductCard product={product} />
                </StaggerItem>
              ))}
            </ProductGrid>
          )}
        </section>
      </div>

      <PaginationBar
        pagination={data.pagination}
        searchParams={new URLSearchParams(
          Object.entries(params).flatMap(([key, value]) =>
            typeof value === "string" ? [[key, value]] : [],
          ),
        )}
      />
    </div>
  );
}
