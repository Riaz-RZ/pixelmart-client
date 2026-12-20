"use client";

import { useState } from "react";
import Link from "next/link";
import { Sparkles, Search } from "lucide-react";

import { StaggerItem } from "@/components/motion/stagger";
import { ProductCard } from "@/components/product/product-card";
import { ProductGrid } from "@/components/product/product-grid";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { describeApiError } from "@/lib/error-map";
import { useRecommendations, type RecommendationData } from "@/lib/queries/ai";
import type { ProductSummary } from "@/types/models";

/**
 * AI Discover (ROUTE_MAP §4 / plan §7.8, assignment §Phase 10): the query
 * goes to Express, which ranks approved products with the provider and
 * returns `{ source, products, explanation? }`.
 *
 * The 502 `AI_UPSTREAM_ERROR` response carries its own fallback products —
 * in that case we render them with a banner instead of an error page, so
 * the user always sees something useful (error-map §13.1).
 */

const EXAMPLE_QUERIES = [
  "dark portfolio template for a photographer",
  "UI kit for a finance app",
  "React dashboard source code",
  "Instagram post templates",
];

/** Extracts the fallback payload the server attaches to a 502. */
function fallbackFrom(error: unknown): RecommendationData | null {
  if (!(error instanceof ApiError) || error.code !== "AI_UPSTREAM_ERROR") {
    return null;
  }
  const data = error.data as RecommendationData | undefined;
  return data && Array.isArray(data.products) ? data : null;
}

export default function DiscoverPage() {
  const [input, setInput] = useState("");
  const [submitted, setSubmitted] = useState("");
  const recommendations = useRecommendations(submitted);

  function runQuery(value: string) {
    const trimmed = value.trim();
    if (trimmed.length < 2) return;
    setInput(trimmed);
    setSubmitted(trimmed);
  }

  const data = recommendations.data;
  const fallback = recommendations.isError ? fallbackFrom(recommendations.error) : null;
  const products = data?.products ?? fallback?.products ?? [];
  const isLoading = recommendations.isFetching && submitted !== "";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
          <Sparkles className="size-3.5" aria-hidden="true" />
          AI-powered
        </span>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          AI Discover
        </h1>
        <p className="mt-2 text-muted-foreground">
          Describe what you&apos;re looking for in plain words — the AI picks the
          best matches from our catalog and explains why.
        </p>
      </header>

      <form
        className="mx-auto mt-8 flex max-w-2xl gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          runQuery(input);
        }}
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="e.g. a minimal landing page for a bakery"
            minLength={2}
            maxLength={300}
            aria-label="Describe the product you want"
            className="pl-9"
          />
        </div>
        <Button type="submit" loading={isLoading} disabled={input.trim().length < 2}>
          Discover
        </Button>
      </form>

      {submitted === "" ? (
        <div className="mx-auto mt-8 max-w-2xl text-center">
          <p className="text-sm text-muted-foreground">Try one of these:</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {EXAMPLE_QUERIES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => runQuery(example)}
                className="cursor-pointer rounded-full border border-border bg-card px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                {example}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <section aria-live="polite" aria-busy={isLoading} className="mt-10">
        {isLoading ? (
          <div>
            <p className="mb-4 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Sparkles className="size-4 animate-pulse text-primary" aria-hidden="true" />
              Asking the AI to find the best matches…
            </p>
            <ProductGrid>
              {[1, 2, 3, 4].map((item) => (
                <Skeleton key={item} className="aspect-4/3 w-full rounded-[--radius-md]" />
              ))}
            </ProductGrid>
          </div>
        ) : recommendations.isError && !fallback ? (
          <div className="rounded-md border border-border bg-card">
            <ErrorState
              error={recommendations.error}
              onRetry={() => void recommendations.refetch()}
            />
          </div>
        ) : data || fallback ? (
          products.length === 0 ? (
            <div className="rounded-md border border-border bg-card">
              <EmptyState
                icon={Sparkles}
                title="No matches found"
                description="The AI couldn't find anything fitting for that description — try a broader one."
                action={
                  <Button asChild variant="secondary">
                    <Link href="/products">Browse the full catalog</Link>
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="space-y-6">
              {fallback ? (
                <div
                  role="status"
                  className="rounded-md border border-warning/30 bg-warning/5 p-4 text-sm"
                >
                  <p className="font-medium">AI recommendations are temporarily unavailable.</p>
                  <p className="mt-1 text-muted-foreground">
                    Showing keyword results instead — {describeApiError(
                      recommendations.error,
                    ).description.toLowerCase()}
                  </p>
                </div>
              ) : null}
              {data?.explanation ? (
                <p className="text-center text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Because you asked for “{submitted}”: </span>
                  {data.explanation}
                </p>
              ) : null}
              <ProductGrid key={submitted}>
                {products.map((product: ProductSummary) => (
                  <StaggerItem key={product._id} className="h-full">
                    <ProductCard product={product} />
                  </StaggerItem>
                ))}
              </ProductGrid>
            </div>
          )
        ) : null}
      </section>
    </div>
  );
}
