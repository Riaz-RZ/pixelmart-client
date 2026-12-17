import Link from "next/link";

import { cn } from "@/lib/utils";

/** Brand mark: ember pixel glyph + Space Grotesk wordmark (DESIGN_SYSTEM §3). */
export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="PixelMart home"
      className={cn("flex items-center gap-2.5", className)}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-6 shrink-0"
        fill="none"
      >
        <rect x="2" y="2" width="9" height="9" rx="2" className="fill-primary" />
        <rect
          x="13"
          y="2"
          width="9"
          height="9"
          rx="2"
          className="fill-primary/40"
        />
        <rect
          x="2"
          y="13"
          width="9"
          height="9"
          rx="2"
          className="fill-primary/40"
        />
        <rect x="13" y="13" width="9" height="9" rx="2" className="fill-primary" />
      </svg>
      <span className="font-display text-lg font-bold tracking-tight">
        Pixel<span className="text-brand-text">Mart</span>
      </span>
    </Link>
  );
}
