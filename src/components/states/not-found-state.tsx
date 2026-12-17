"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * 404 body (DESIGN_SYSTEM §10): oversized display "404", search, home link.
 * Used by the global `not-found.tsx`.
 */
export function NotFoundState() {
  const router = useRouter();
  const [q, setQ] = useState("");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = q.trim();
    router.push(trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : "/products");
  }

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-5 px-6 text-center">
      <p
        aria-hidden="true"
        className="font-display text-7xl font-bold tracking-tighter text-foreground/10 sm:text-8xl"
      >
        404
      </p>
      <div className="space-y-1.5">
        <h1 className="font-display text-2xl font-semibold">Page not found</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          The page you’re looking for doesn’t exist or is no longer available.
        </p>
      </div>

      <form onSubmit={onSubmit} className="flex w-full max-w-sm gap-2" role="search">
        <Input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search for assets…"
          aria-label="Search products"
        />
        <Button type="submit">
          <Search aria-hidden="true" />
          Search
        </Button>
      </form>

      <Button asChild variant="outline">
        <Link href="/">Back to home</Link>
      </Button>
    </div>
  );
}
