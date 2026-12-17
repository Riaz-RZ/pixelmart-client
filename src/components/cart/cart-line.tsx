"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/format";
import type { ProductSummary } from "@/types/models";

export function CartLine({
  product,
  quantity,
  onQuantityChange,
  onRemove,
}: {
  product: ProductSummary;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
}) {
  return (
    <article className="flex gap-4 rounded-md border border-border bg-card p-4">
      <Link
        href={`/products/${product._id}`}
        className="relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-sm bg-surface-2"
      >
        <Image
          src={product.thumbnail}
          alt=""
          fill
          sizes="112px"
          className="object-cover"
        />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={`/products/${product._id}`} className="font-display font-semibold hover:underline">
          {product.name}
        </Link>
        <p className="mt-1 text-sm text-muted-foreground">{product.sellerName}</p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center rounded-sm border border-border">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Decrease ${product.name} quantity`}
              onClick={() => onQuantityChange(quantity - 1)}
              disabled={quantity <= 1}
            >
              <Minus aria-hidden="true" />
            </Button>
            <span className="w-10 text-center text-sm font-medium tabular-nums" aria-live="polite">
              {quantity}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Increase ${product.name} quantity`}
              onClick={() => onQuantityChange(quantity + 1)}
              disabled={quantity >= 5}
            >
              <Plus aria-hidden="true" />
            </Button>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-semibold">
              {formatMoney(product.effectivePrice * quantity)}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remove ${product.name} from cart`}
              onClick={onRemove}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
