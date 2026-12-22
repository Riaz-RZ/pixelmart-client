import Image from "next/image";

import { CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { ProductSummary } from "@/types/models";

/** Category enum value → display label (same lookup as ProductCard). */
function categoryLabel(value: string) {
  return CATEGORIES.find((item) => item.value === value)?.label ?? value;
}

/**
 * Placement for the six floating tiles (lg+ only): right-side scatter,
 * each with its own tilt and its own drift phase (`delay` is fed into
 * `animationDelay` so the bobbing never moves in lockstep).
 */
const TILES = [
  { className: "top-[7%] right-[25%] w-[196px] -rotate-[7deg]", delay: "0s" },
  { className: "top-[3%] right-[3%] w-[212px] rotate-[5deg]", delay: "-2s" },
  { className: "top-[40%] right-[13%] w-[204px] -rotate-[3deg]", delay: "-4s" },
  { className: "top-[70%] right-[28%] w-[188px] rotate-[6deg]", delay: "-1s" },
  { className: "top-[66%] right-[1%] w-[206px] -rotate-[8deg]", delay: "-5s" },
  { className: "top-[35%] right-[38%] w-[154px] rotate-[9deg] hidden xl:block", delay: "-3s" },
] as const;

/**
 * HeroBackdrop — the "asset constellation" behind the home hero copy.
 *
 * Decorative only: `aria-hidden`, `pointer-events-none`, clipped by the
 * hero's `overflow-hidden`, and hidden below lg so the text column never
 * fights the tiles on small screens. Real catalog thumbnails (the section's
 * featured products) are loaded lazily so they never compete with the H1
 * for LCP; the radial veil fades them out behind the copy and uses the
 * theme's `--color-background`, so contrast holds in light *and* dark mode.
 * Returns null when the catalog is empty — the hero still renders fine.
 */
export function HeroBackdrop({ products }: { products: ProductSummary[] }) {
  if (products.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 hidden lg:block"
    >
      {products.slice(0, TILES.length).map((product, index) => {
        const tile = TILES[index];
        return (
          <div
            key={product._id}
            style={{ animationDelay: tile.delay }}
            className={cn(
              "absolute aspect-[4/3] overflow-hidden rounded-2xl border-[3px] border-background",
              "shadow-[0_22px_48px_rgba(13,13,18,0.16)]",
              "animate-[hero-drift_9s_ease-in-out_infinite_alternate] motion-reduce:animate-none",
              tile.className,
            )}
          >
            <Image
              src={product.thumbnail}
              alt=""
              fill
              sizes="220px"
              className="object-cover"
            />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-3 pb-2 pt-6 text-[10px] font-bold uppercase tracking-wider text-white">
              {categoryLabel(product.category)}
            </span>
          </div>
        );
      })}

      {/* Veil: fades every tile out behind the copy so text contrast holds.
          The opaque core is sized to cover the text column at lg widths and
          naturally recedes at xl+, where the tiles have room to breathe. */}
      <div className="absolute inset-0 bg-[radial-gradient(720px_620px_at_30%_50%,var(--color-background)_40%,transparent_80%)]" />
    </div>
  );
}
