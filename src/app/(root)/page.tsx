import Link from "next/link";

import { FeaturesSection } from "@/components/home/features-section";
import { Hero } from "@/components/home/hero";
import { HomeSection } from "@/components/home/home-section";
import { ProductSection } from "@/components/home/product-section";
import { SellerCard, type FeaturedSeller } from "@/components/home/seller-card";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { ReviewCard } from "@/components/reviews/review-card";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { apiServer } from "@/lib/api-server";
import type { Category, ProductSummary, Review } from "@/types/models";

/** Right-aligned section action — one link per heading (DESIGN_SYSTEM §15). */
function ViewAll({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="rounded-sm text-sm font-medium text-brand-text hover:underline focus-visible:outline-2 focus-visible:outline-ring"
    >
      View all
    </Link>
  );
}

/**
 * Home (ROUTE_MAP §5) — SSR reads through `apiServer` in one
 * `Promise.all` (plan §5.1): a failing endpoint lands in the segment's
 * `error.tsx` (state E), each empty section renders an `EmptyState`
 * (state N), and `loading.tsx` mirrors the above-the-fold geometry (L).
 */
export default async function HomePage() {
  const [featured, trending, recent, sellers, reviews, categories] =
    await Promise.all([
      apiServer<{ products: ProductSummary[] }>("/api/products/featured"),
      apiServer<{ products: ProductSummary[] }>(
        "/api/products/trending?limit=8",
      ),
      apiServer<{ products: ProductSummary[] }>("/api/products/recent?limit=8"),
      apiServer<{ sellers: FeaturedSeller[] }>("/api/sellers/featured?limit=6"),
      apiServer<{ reviews: Review[] }>("/api/reviews/featured?limit=6"),
      apiServer<{ categories: Category[] }>("/api/categories"),
    ]);

  return (
    <>
      <Hero categories={categories.categories} />

      <ProductSection
        id="featured"
        title="Featured this week"
        description="Hand-picked releases from the catalog."
        action={<ViewAll href="/products" />}
        products={featured.products}
        emptyTitle="Nothing featured yet"
        emptyDescription="Curated picks appear here as soon as they are approved."
      />

      <ProductSection
        id="trending"
        title="Trending now"
        description="What buyers are downloading right now."
        action={<ViewAll href="/products?sort=best_selling" />}
        products={trending.products}
        emptyTitle="No trend data yet"
        emptyDescription="This section fills in as purchases come in."
      />

      <HomeSection
        id="sellers"
        title="Meet the makers"
        description="Independent creators behind the catalog."
        isEmpty={sellers.sellers.length === 0}
        empty={
          <EmptyState
            title="No sellers yet"
            description="Approved stores show up here as soon as they open."
            action={
              <Button asChild variant="secondary">
                <Link href="/dashboard/become-seller">Open a store</Link>
              </Button>
            }
          />
        }
      >
        <Stagger className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {sellers.sellers.map((seller) => (
            <StaggerItem key={seller._id}>
              <SellerCard seller={seller} />
            </StaggerItem>
          ))}
        </Stagger>
      </HomeSection>

      <ProductSection
        id="recent"
        title="Fresh arrivals"
        description="The latest approved additions."
        action={<ViewAll href="/products?sort=newest" />}
        products={recent.products}
        emptyTitle="No products yet"
        emptyDescription="Newly approved products land here first."
      />

      <HomeSection
        id="reviews"
        title="Loved by buyers"
        description="What buyers said after they shipped with these assets."
        isEmpty={reviews.reviews.length === 0}
        empty={
          <EmptyState
            title="No reviews yet"
            description="Reviews show up once buyers start rating their purchases."
            action={
              <Button asChild variant="secondary">
                <Link href="/products">Browse the catalog</Link>
              </Button>
            }
          />
        }
      >
        <Stagger className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {reviews.reviews.map((review) => (
            <StaggerItem key={review._id}>
              <ReviewCard review={review} />
            </StaggerItem>
          ))}
        </Stagger>
      </HomeSection>

      <FeaturesSection />
    </>
  );
}
