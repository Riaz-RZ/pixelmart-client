import Link from "next/link";

import { CategoryChips } from "@/components/home/category-chips";
import { HeroBackdrop } from "@/components/home/hero-backdrop";
import { SearchBar } from "@/components/layout/search-bar";
import { Button } from "@/components/ui/button";
import type { Category, ProductSummary } from "@/types/models";

/**
 * Home hero (DESIGN_SYSTEM §2.3 — `display` face at 40→60px, used once
 * per page) with the catalog search, the primary CTA and category
 * quick-links.
 *
 * The search is a `SearchBar` sized up for the banner: submitting pushes
 * `/products?q=…`, so the Explore page opens with the keyword applied and
 * editable. The copy around it is static on purpose — it is the LCP
 * element and must paint immediately.
 *
 * Behind the copy sits `HeroBackdrop` (featured product tiles, lg+ only,
 * decorative) — it is aria-hidden and pointer-events-none, and the veil
 * keeps the text column's contrast intact. The copy itself stays fully
 * static so the backdrop never delays LCP.
 */
export function Hero({
  categories,
  products,
}: {
  categories: Category[];
  products: ProductSummary[];
}) {
  return (
    <section className="relative mx-auto max-w-7xl overflow-hidden px-4 pb-10 pt-16 sm:px-6 md:pt-24 lg:px-8">
      <HeroBackdrop products={products} />

      <div className="relative z-10 max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-text">
          Curated digital marketplace
        </p>
        <h1 className="mt-4 font-display text-4xl font-bold leading-[1.05] tracking-tighter sm:text-5xl md:text-6xl">
          Premium assets for people who ship.
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted-foreground">
          Templates, UI kits, icons and mockups from working designers —
          reviewed, versioned and ready to use.
        </p>

        <SearchBar
          size="lg"
          label="Search the marketplace"
          placeholder="Search by product, creator, software or asset type…"
          className="mt-7 max-w-xl"
        />

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button asChild size="lg">
            <Link href="/products">Explore products</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      </div>

      {/* z-10: the backdrop's veil is a positioned z-0 layer and would
          otherwise paint over the static chips row */}
      <div className="relative z-10">
        <CategoryChips categories={categories} />
      </div>
    </section>
  );
}
