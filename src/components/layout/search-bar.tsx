"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";

/**
 * Navbar search (DESIGN_SYSTEM §9.1): pushes URL state to the catalog —
 * `/products?q=…` is the single source of truth (plan §10).
 */
export function SearchBar({ className }: { className?: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");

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
      aria-label="Search products"
    >
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search assets…"
          aria-label="Search products"
          className="h-9 rounded-full pl-9 pr-3.5"
        />
      </div>
    </form>
  );
}
