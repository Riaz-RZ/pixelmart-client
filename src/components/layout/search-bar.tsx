"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Reusable catalog search (DESIGN_SYSTEM §9.1): pushes URL state to the
 * catalog — `/products?q=…` is the single source of truth (plan §10).
 *
 * Rendered in the home hero (`size="lg"` with a field-specific
 * placeholder); `size="sm"` is the default for any tighter placement.
 * Submitting always lands on the identical Explore results, where the
 * keyword stays editable in the toolbar.
 */
export function SearchBar({
  className,
  size = "sm",
  placeholder = "Search assets…",
  label = "Search products",
}: {
  className?: string;
  size?: "sm" | "lg";
  placeholder?: string;
  label?: string;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const large = size === "lg";

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = q.trim();
    router.push(trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : "/products");
  }

  return (
    <form
      role="search"
      onSubmit={onSubmit}
      className={className}
      aria-label={label}
    >
      <div className="relative">
        <Search
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground",
            large ? "left-4 size-5" : "left-3 size-4",
          )}
        />
        <Input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          aria-label={label}
          className={cn(
            "rounded-full",
            large ? "h-12 pl-12 pr-4 text-base" : "h-9 pl-9 pr-3.5",
          )}
        />
      </div>
    </form>
  );
}
