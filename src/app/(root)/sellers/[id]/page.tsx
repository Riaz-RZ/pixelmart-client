import Image from "next/image";

import { ProductCard } from "@/components/product/product-card";
import { ProductGrid } from "@/components/product/product-grid";
import { StaggerItem } from "@/components/motion/stagger";
import { EmptyState } from "@/components/states/empty-state";
import { apiServer } from "@/lib/api-server";
import type { Pagination } from "@/types/api";
import type { ProductSummary, SellerPublic } from "@/types/models";

type SellerData = {
  seller: SellerPublic;
  products: ProductSummary[];
  pagination: Pagination;
};

export default async function SellerStorePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await apiServer<SellerData>(`/api/sellers/${id}`);
  const { seller, products, pagination } = data;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="flex items-center gap-4 rounded-md border border-border bg-card p-6">
        {seller.image ? (
          <Image
            src={seller.image}
            alt=""
            width={80}
            height={80}
            className="size-20 rounded-full object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-20 items-center justify-center rounded-full bg-surface-3 font-display text-xl font-semibold"
          >
            {seller.storeName.slice(0, 2).toUpperCase()}
          </span>
        )}
        <div>
          <h1 className="font-display text-3xl font-bold">{seller.storeName}</h1>
          {seller.storeDescription ? (
            <p className="mt-1 text-muted-foreground">{seller.storeDescription}</p>
          ) : null}
          <p className="mt-2 text-sm text-muted-foreground">
            {pagination.total} {pagination.total === 1 ? "product" : "products"}
            {seller.averageRating !== null
              ? ` · ${seller.averageRating.toFixed(1)} average rating`
              : ""}
          </p>
        </div>
      </header>

      <section className="mt-8" aria-labelledby="store-products-heading">
        <h2 id="store-products-heading" className="mb-5 font-display text-2xl font-bold">
          Store products
        </h2>
        {products.length === 0 ? (
          <div className="rounded-md border border-border bg-card">
            <EmptyState
              title="No products available"
              description="This seller does not have any approved products yet."
            />
          </div>
        ) : (
          <ProductGrid>
            {products.map((product) => (
              <StaggerItem key={product._id} className="h-full">
                <ProductCard product={product} />
              </StaggerItem>
            ))}
          </ProductGrid>
        )}
      </section>
    </div>
  );
}
