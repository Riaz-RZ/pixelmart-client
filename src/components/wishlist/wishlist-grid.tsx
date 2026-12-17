"use client";

import Link from "next/link";
import { Heart } from "lucide-react";

import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Button } from "@/components/ui/button";
import { SkeletonGrid } from "@/components/states/skeleton-grid";
import { ProductCard } from "@/components/product/product-card";
import { ProductGrid } from "@/components/product/product-grid";
import { StaggerItem } from "@/components/motion/stagger";
import { useRemoveWishlist, useWishlist } from "@/lib/queries/wishlist";

export function WishlistGrid() {
  const wishlist = useWishlist(true);
  const remove = useRemoveWishlist();

  if (wishlist.isLoading) return <SkeletonGrid count={4} />;
  if (wishlist.error) return <ErrorState onRetry={() => void wishlist.refetch()} />;

  const products = wishlist.data?.products ?? [];
  if (products.length === 0) {
    return (
      <div className="rounded-md border border-border bg-card">
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Save products you want to revisit later."
          action={
            <Button asChild>
              <Link href="/products">Explore products</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <ProductGrid>
      {products.map((product) => (
        <StaggerItem key={product._id} className="h-full">
          <div className="relative h-full">
            <ProductCard product={product} />
            <Button
              variant="secondary"
              size="sm"
              className="absolute right-3 top-3 z-10"
              loading={remove.isPending}
              onClick={() => remove.mutate(product._id)}
            >
              Remove
            </Button>
          </div>
        </StaggerItem>
      ))}
    </ProductGrid>
  );
}
