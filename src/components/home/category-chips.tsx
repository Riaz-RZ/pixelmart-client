import Link from "next/link";

import { cn } from "@/lib/utils";
import type { Category } from "@/types/models";

/**
 * Category quick-links under the hero — one chip per §4.5 value, each
 * deep-linking into the catalog (`/products?category=…`). Chips are 44px
 * tall for touch targets (DESIGN_SYSTEM §12).
 */
export function CategoryChips({ categories }: { categories: Category[] }) {
  if (categories.length === 0) return null;

  return (
    <ul
      aria-label="Browse by category"
      className="flex flex-wrap gap-2 pt-8"
    >
      {categories.map((category) => (
        <li key={category.value}>
          <Link
            href={`/products?category=${category.value}`}
            className={cn(
              "inline-flex min-h-11 items-center rounded-full border border-border px-4",
              "text-sm text-muted-foreground transition-colors duration-tap",
              "hover:border-primary/40 hover:bg-primary/5 hover:text-foreground",
              "focus-visible:outline-2 focus-visible:outline-ring",
            )}
          >
            {category.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
