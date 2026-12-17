"use client";

import { useSearchParams } from "next/navigation";

import { CATEGORIES, SORT_LABELS } from "@/lib/constants";
import { useCatalogFilters } from "@/hooks/use-catalog-filters";
import { cn } from "@/lib/utils";
import type { CatalogSort } from "@/types/models";

const fieldClass =
  "h-10 w-full rounded-sm border border-input bg-card px-3 text-sm text-foreground";

export function FilterPanel({ className }: { className?: string }) {
  const { setParam } = useCatalogFilters();
  const params = useSearchParams();

  return (
    <div className={cn("space-y-6", className)}>
      <div>
        <label htmlFor="category" className="mb-2 block text-sm font-medium">
          Category
        </label>
        <select
          key={`category-${params.get("category") ?? ""}`}
          id="category"
          className={fieldClass}
          defaultValue={params.get("category") ?? ""}
          onChange={(event) => setParam("category", event.target.value || undefined)}
        >
          <option value="">All categories</option>
          {CATEGORIES.map((category) => (
            <option key={category.value} value={category.value}>
              {category.label}
            </option>
          ))}
        </select>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Price range</legend>
        <div className="grid grid-cols-2 gap-2">
          <label>
            <span className="sr-only">Minimum price</span>
            <input
              key={`min-price-${params.get("minPrice") ?? ""}`}
              type="number"
              min="0"
              step="1"
              defaultValue={params.get("minPrice") ?? ""}
              placeholder="Min"
              className={fieldClass}
              onBlur={(event) => setParam("minPrice", event.target.value || undefined)}
            />
          </label>
          <label>
            <span className="sr-only">Maximum price</span>
            <input
              key={`max-price-${params.get("maxPrice") ?? ""}`}
              type="number"
              min="0"
              step="1"
              defaultValue={params.get("maxPrice") ?? ""}
              placeholder="Max"
              className={fieldClass}
              onBlur={(event) => setParam("maxPrice", event.target.value || undefined)}
            />
          </label>
        </div>
      </fieldset>

      <div>
        <label htmlFor="minRating" className="mb-2 block text-sm font-medium">
          Minimum rating
        </label>
        <select
          key={`rating-${params.get("minRating") ?? ""}`}
          id="minRating"
          className={fieldClass}
          defaultValue={params.get("minRating") ?? ""}
          onChange={(event) => setParam("minRating", event.target.value || undefined)}
        >
          <option value="">Any rating</option>
          {[5, 4, 3, 2, 1].map((rating) => (
            <option key={rating} value={rating}>
              {rating} stars and up
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="software" className="mb-2 block text-sm font-medium">
          Software
        </label>
        <input
          key={`software-${params.get("software") ?? ""}`}
          id="software"
          type="text"
          defaultValue={params.get("software") ?? ""}
          placeholder="Figma, HTML…"
          className={fieldClass}
          onBlur={(event) => setParam("software", event.target.value.trim() || undefined)}
        />
      </div>

      <div>
        <label htmlFor="sort" className="mb-2 block text-sm font-medium">
          Sort
        </label>
        <select
          key={`sort-${params.get("sort") ?? "newest"}`}
          id="sort"
          className={fieldClass}
          defaultValue={params.get("sort") ?? "newest"}
          onChange={(event) =>
            setParam("sort", event.target.value as CatalogSort)
          }
        >
          {Object.entries(SORT_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
