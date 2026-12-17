import Link from "next/link";

import { HomeSection } from "@/components/home/home-section";
import { StaggerItem } from "@/components/motion/stagger";
import { ProductCard } from "@/components/product/product-card";
import { ProductGrid } from "@/components/product/product-grid";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import type { ProductSummary } from "@/types/models";

/**
 * Product section for the home page (featured / trending / recent):
 * heading + staggered grid, or an `EmptyState` when the API returns
 * nothing (plan §7.4 — empty ≠ error).
 */
export function ProductSection({
  id,
  title,
  description,
  action,
  products,
  emptyTitle,
  emptyDescription,
}: {
  id: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  products: ProductSummary[];
  emptyTitle: string;
  emptyDescription: string;
}) {
  return (
    <HomeSection
      id={id}
      title={title}
      description={description}
      action={action}
      isEmpty={products.length === 0}
      empty={
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          action={
            <Button asChild variant="secondary">
              <Link href="/products">Browse the catalog</Link>
            </Button>
          }
        />
      }
    >
      <ProductGrid>
        {products.map((product) => (
          <StaggerItem key={product._id}>
            <ProductCard product={product} />
          </StaggerItem>
        ))}
      </ProductGrid>
    </HomeSection>
  );
}
