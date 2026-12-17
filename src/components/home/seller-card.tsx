import Image from "next/image";
import Link from "next/link";

import { cn, initialsOf } from "@/lib/utils";

/** Featured-seller projection (contract §6.9 `GET /api/sellers/featured`). */
export type FeaturedSeller = {
  _id: string;
  name: string;
  storeName: string;
  image: string | null;
  productCount: number;
};

/**
 * SellerCard (DESIGN_SYSTEM §5.1): avatar → store name → stats row.
 * Used on the home strip; the full store page is `/sellers/[id]`.
 */
export function SellerCard({
  seller,
  className,
}: {
  seller: FeaturedSeller;
  className?: string;
}) {
  return (
    <Link
      href={`/sellers/${seller._id}`}
      className={cn(
        "group flex h-full flex-col items-center gap-3 rounded-[--radius-md] border border-border bg-card p-5 text-center",
        "transition-[transform,box-shadow] duration-tap hover:-translate-y-0.5 hover:shadow-md",
        "focus-visible:outline-2 focus-visible:outline-ring",
        className,
      )}
    >
      {seller.image ? (
        <Image
          src={seller.image}
          alt={`${seller.storeName} avatar`}
          width={56}
          height={56}
          className="size-14 rounded-full object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="flex size-14 items-center justify-center rounded-full bg-surface-3 font-display text-lg font-semibold text-muted-foreground"
        >
          {initialsOf(seller.storeName)}
        </span>
      )}
      <span className="min-w-0">
        <span className="block truncate font-display text-sm font-semibold">
          {seller.storeName}
        </span>
        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
          {seller.name}
        </span>
      </span>
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span>
          {seller.productCount} {seller.productCount === 1 ? "product" : "products"}
        </span>
      </span>
    </Link>
  );
}
