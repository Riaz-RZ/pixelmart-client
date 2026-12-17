import { Stagger } from "@/components/motion/stagger";
import { cn } from "@/lib/utils";

/**
 * Product grid (DESIGN_SYSTEM §5.2): 1-up → 2-up `sm` → 3-up `lg` →
 * 4-up `xl`, gap-6. Rendered as a stagger container — children should be
 * `StaggerItem`s wrapping `ProductCard`s (≤8 items, inside the 12-item
 * motion cap).
 */
export function ProductGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Stagger
      className={cn(
        "grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
        className,
      )}
    >
      {children}
    </Stagger>
  );
}
