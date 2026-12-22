import Image from "next/image";
import Link from "next/link";

import { Price } from "@/components/product/price";
import { RatingStars } from "@/components/product/rating-stars";
import { CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { ProductSummary } from "@/types/models";

/** Category enum value → display label (falls back to the raw value). */
function categoryLabel(value: string) {
  return CATEGORIES.find((item) => item.value === value)?.label ?? value;
}

/**
 * ProductCard (DESIGN_SYSTEM §5.1): 4:3 image with badge slot → category
 * eyebrow → title (2-line clamp) → seller → footer row Price +
 * RatingStars. The whole card is one `<Link>`; hover lifts 2px and
 * scales the image 1.03. Purchase/wishlist actions land with Phases 5/6
 * (role-aware) — the card itself is role-neutral markup.
 */
export function ProductCard({
  product,
  className,
}: {
  product: ProductSummary;
  className?: string;
}) {
  const onSale =
    product.discountPrice !== null && product.discountPrice < product.regularPrice;
  const discountPercent = onSale
    ? Math.round((1 - product.effectivePrice / product.regularPrice) * 100)
    : 0;
  const isFree = product.effectivePrice === 0;

  return (
    <Link
      href={`/products/${product._id}`}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-[--radius-md] border border-border bg-card transition-[transform,box-shadow] duration-tap hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-ring",
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-surface-2">
        <Image
          src={product.thumbnail}
          alt={`${product.name} preview`}
          fill
          sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-enter group-hover:scale-[1.03]"
        />
        {isFree ? (
          <span className="absolute left-3 top-3 rounded-full bg-brand px-2.5 py-0.5 text-xs font-semibold text-brand-foreground">
            Free
          </span>
        ) : discountPercent > 0 ? (
          <span className="absolute left-3 top-3 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold tabular-nums text-primary-foreground">
            −{discountPercent}%
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {categoryLabel(product.category)}
        </p>
        <h3 className="mt-1 line-clamp-2 font-display text-base font-semibold leading-snug">
          {product.name}
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">{product.sellerName}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <Price
            regularPrice={product.regularPrice}
            discountPrice={product.discountPrice}
            effectivePrice={product.effectivePrice}
          />
          <RatingStars avg={product.rating.avg} className="shrink-0" />
        </div>
      </div>
    </Link>
  );
}
