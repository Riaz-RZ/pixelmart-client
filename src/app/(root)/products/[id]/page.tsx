import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductDescription } from "@/components/product/product-description";
import { Price } from "@/components/product/price";
import { ProductCard } from "@/components/product/product-card";
import { ProductGrid } from "@/components/product/product-grid";
import { PurchaseAffordance } from "@/components/product/purchase-affordance";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { RatingStars } from "@/components/product/rating-stars";
import { ReviewCard } from "@/components/reviews/review-card";
import { ReviewForm } from "@/components/reviews/review-form";
import { ScrollToHash } from "@/components/product/scroll-to-hash";
import { StaggerItem } from "@/components/motion/stagger";
import { EmptyState } from "@/components/states/empty-state";
import { apiServer } from "@/lib/api-server";
import { CATEGORIES } from "@/lib/constants";
import type { Pagination } from "@/types/api";
import type { Product, ProductSummary, Review } from "@/types/models";

type DetailData = { product: Product };
type ReviewData = { reviews: Review[]; pagination: Pagination };
type RelatedData = { products: ProductSummary[] };

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    const data = await apiServer<DetailData>(`/api/products/${id}`);
    return {
      title: data.product.name,
      description: data.product.shortDescription,
      openGraph: { images: [data.product.thumbnail] },
    };
  } catch {
    return { title: "Product not found" };
  }
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [detail, reviewData] = await Promise.all([
    apiServer<DetailData>(`/api/products/${id}`),
    apiServer<ReviewData>(`/api/products/${id}/reviews?limit=6&page=1&sort=newest`),
  ]);

  const product = detail.product;
  if (!product) notFound();

  const category = CATEGORIES.find((item) => item.value === product.category);
  const related = await apiServer<RelatedData>(
    `/api/products?category=${encodeURIComponent(product.category)}&limit=4&sort=newest`,
  );
  const relatedProducts = related.products
    .filter((item) => item._id !== product._id)
    .slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <ScrollToHash />
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted-foreground">
        <Link href="/products" className="hover:text-foreground">Explore</Link>
        <span aria-hidden="true"> / </span>
        <span>{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <div className="relative aspect-16/10 overflow-hidden rounded-md border border-border bg-surface-2">
            <Image
              src={product.thumbnail}
              alt={`${product.name} preview`}
              fill
              priority
              sizes="(min-width: 1024px) 70vw, 100vw"
              className="object-cover"
            />
          </div>
          {product.previewImages.length > 1 ? (
            <div className="grid grid-cols-2 gap-4">
              {product.previewImages.slice(1).map((image, index) => (
                <div key={image} className="relative aspect-16/10 overflow-hidden rounded-md border border-border bg-surface-2">
                  <Image
                    src={image}
                    alt={`${product.name} preview ${index + 2}`}
                    fill
                    sizes="(min-width: 768px) 32vw, 50vw"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <aside className="h-fit rounded-md border border-border bg-card p-6 lg:sticky lg:top-24">
          {category ? (
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-brand-text">
              {category.label}
            </p>
          ) : null}
          <h1 className="font-display text-3xl font-bold leading-tight">{product.name}</h1>
          <Link
            href={`/sellers/${product.sellerId}`}
            className="mt-2 inline-block text-sm text-muted-foreground hover:text-foreground"
          >
            by {product.sellerName}
          </Link>
          <div className="mt-4 flex items-center gap-2">
            <RatingStars avg={product.rating.avg} count={product.rating.count} />
            <span className="text-xs text-muted-foreground">{product.totalSales} sales</span>
          </div>
          <div className="my-6">
            <Price
              regularPrice={product.regularPrice}
              discountPrice={product.discountPrice}
              effectivePrice={product.effectivePrice}
            />
          </div>
          {product.tags.length > 0 ? (
            <ul className="mb-6 flex flex-wrap gap-2" aria-label="Product tags">
              {product.tags.map((tag) => (
                <li key={tag} className="rounded-full bg-accent px-2.5 py-1 text-xs text-accent-foreground">
                  {tag}
                </li>
              ))}
            </ul>
          ) : null}
          <PurchaseAffordance productId={product._id} />
          <div className="mt-3">
            <WishlistButton productId={product._id} />
          </div>
        </aside>
      </div>

      <section className="mt-10 max-w-3xl" aria-labelledby="description-heading">
        <h2 id="description-heading" className="mb-4 font-display text-2xl font-bold">
          About this product
        </h2>
        <ProductDescription markdown={product.fullDescription} />
      </section>

      <section id="reviews" className="mt-12 scroll-mt-24" aria-labelledby="reviews-heading">
        <h2 id="reviews-heading" className="font-display text-2xl font-bold">
          Reviews
        </h2>
        {reviewData.reviews.length === 0 ? (
          <div className="mt-4 rounded-md border border-border bg-card">
            <EmptyState
              title="No reviews yet"
              description="This product has not received any reviews."
            />
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {reviewData.reviews.map((review) => (
              <ReviewCard key={review._id} review={review} />
            ))}
          </div>
        )}
        <ReviewForm productId={product._id} />
      </section>

      {relatedProducts.length > 0 ? (
        <section className="mt-12" aria-labelledby="related-heading">
          <h2 id="related-heading" className="mb-5 font-display text-2xl font-bold">
            Related products
          </h2>
          <ProductGrid>
            {relatedProducts.map((item) => (
              <StaggerItem key={item._id} className="h-full">
                <ProductCard product={item} />
              </StaggerItem>
            ))}
          </ProductGrid>
        </section>
      ) : null}
    </div>
  );
}
