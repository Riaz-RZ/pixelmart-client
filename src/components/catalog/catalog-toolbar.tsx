"use client";

import { Filter, Search, X } from "lucide-react";
import { useSearchParams } from "next/navigation";

import { FilterPanel } from "@/components/catalog/filter-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CATEGORIES, SORT_LABELS } from "@/lib/constants";
import { useCatalogFilters } from "@/hooks/use-catalog-filters";
import type { CatalogSort, ProductCategory } from "@/types/models";

export function CatalogToolbar({ total, initialSearch = "" }: { total: number; initialSearch?: string }) {
  const { search, setSearch, activeParams, clearAll, setParam } = useCatalogFilters(initialSearch);
  const params = useSearchParams();

  return (
    <div className="mb-6 space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products"
            aria-label="Search products"
            className="h-11 pl-9"
          />
        </div>

        <div className="hidden lg:block">
          <label htmlFor="catalog-sort" className="sr-only">
            Sort products
          </label>
          <select
            id="catalog-sort"
            className="h-11 rounded-sm border border-input bg-card px-3 text-sm"
            value={params.get("sort") ?? "newest"}
            onChange={(event) => setParam("sort", event.target.value as CatalogSort)}
          >
            {Object.entries(SORT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <Sheet>
          <SheetTrigger asChild>
            <Button variant="secondary" size="lg" className="lg:hidden">
              <Filter aria-hidden="true" />
              Filters
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80 overflow-y-auto">
            <SheetHeader>
              <SheetTitle>Filters</SheetTitle>
            </SheetHeader>
            <div className="mt-6">
              <FilterPanel />
            </div>
          </SheetContent>
        </Sheet>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-1 text-sm text-muted-foreground">
          {total} {total === 1 ? "product" : "products"}
        </p>
        {activeParams.map(([name, value]) => {
          let label = `${name}: ${value}`;
          if (name === "category") {
            label = CATEGORIES.find((item) => item.value === (value as ProductCategory))?.label ?? value;
          } else if (name === "sort") {
            label = SORT_LABELS[value as CatalogSort] ?? value;
          } else if (name === "q") {
            label = `Search: ${value}`;
          } else if (name === "minPrice") {
            label = `Min: $${value}`;
          } else if (name === "maxPrice") {
            label = `Max: $${value}`;
          } else if (name === "minRating") {
            label = `${value}+ stars`;
          } else if (name === "software") {
            label = `Software: ${value}`;
          }
          return (
            <button
              key={`${name}-${value}`}
              type="button"
              onClick={() => setParam(name, undefined)}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-accent px-3 text-xs font-medium text-accent-foreground"
              aria-label={`Remove ${label} filter`}
            >
              {label}
              <X aria-hidden="true" className="size-3.5" />
            </button>
          );
        })}
        {activeParams.length > 0 ? (
          <button
            type="button"
            onClick={clearAll}
            className="h-8 cursor-pointer text-xs font-medium text-brand-text underline-offset-4 hover:underline"
          >
            Clear all
          </button>
        ) : null}
      </div>
    </div>
  );
}
