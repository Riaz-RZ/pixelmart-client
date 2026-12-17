import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Price display (DESIGN_SYSTEM §5.1 footer row): display font, 20px,
 * tabular numerals. Sale shows the effective price + struck-through
 * regular; free renders in brand gold. Math never happens here — the
 * server owns prices (contract §8 rule 4).
 */
export function Price({
  regularPrice,
  discountPrice,
  effectivePrice,
  className,
}: {
  regularPrice: number;
  discountPrice: number | null;
  effectivePrice: number;
  className?: string;
}) {
  if (effectivePrice === 0) {
    return (
      <span
        className={cn(
          "font-display text-xl font-semibold tabular-nums text-brand-text",
          className,
        )}
      >
        Free
      </span>
    );
  }

  const onSale = discountPrice !== null && discountPrice < regularPrice;

  return (
    <span className={cn("inline-flex items-baseline gap-2", className)}>
      <span className="font-display text-xl font-semibold tabular-nums">
        {formatMoney(effectivePrice)}
      </span>
      {onSale ? (
        <span className="text-sm text-muted-foreground line-through tabular-nums">
          {formatMoney(regularPrice)}
        </span>
      ) : null}
    </span>
  );
}
