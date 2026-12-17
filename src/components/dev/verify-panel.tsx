"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/states/error-state";
import { apiGet, ApiError } from "@/lib/api";
import { describeApiError } from "@/lib/error-map";
import type { ErrorCode } from "@/types/api";
import type { Pagination } from "@/types/api";
import type { ProductSummary, Review, SellerPublic } from "@/types/models";

/**
 * Dev-only verification panel (rendered by `app/dev/verify/page.tsx`):
 *
 * 1. **Error map gallery** — every §13.1 code rendered through `ErrorState`
 *    so the acceptance "every error code renders its mapped UI" is
 *    verifiable at a glance.
 * 2. **Contract smoke** — the mock endpoints exercised end-to-end through
 *    the real `apiFetch` seam (R2: contract smoke test per phase), including
 *    the error paths (404/400/401/429/0).
 */

type CheckResult = { name: string; ok: boolean; detail: string };

type ErrorSample = {
  status: number;
  code: ErrorCode;
  message: string;
  retryAfter?: number;
  expected: string;
};

/** Plan §13.1 exhaustive map — one row per code. */
const ERROR_SAMPLES: ErrorSample[] = [
  {
    status: 400,
    code: "VALIDATION_ERROR",
    message: "price must be between 0 and 9999.",
    expected: "Inline field errors (forms) or toast with the message",
  },
  {
    status: 401,
    code: "UNAUTHENTICATED",
    message: "Sign in to continue.",
    expected: "Clear JWT → refetch → retry once; still failing → /login?next=…",
  },
  {
    status: 403,
    code: "FORBIDDEN",
    message: "You don't have access to this resource.",
    expected: "/unauthorized page (or inline for in-page actions)",
  },
  {
    status: 403,
    code: "ACCOUNT_BLOCKED",
    message: "This account has been blocked.",
    expected: "Global blocked dialog → signOut() → /login with explanation",
  },
  {
    status: 404,
    code: "NOT_FOUND",
    message: "Product not found.",
    expected: "notFound() → not-found.tsx (server) / inline empty (lists)",
  },
  {
    status: 409,
    code: "CONFLICT",
    message: "You've already reviewed this product.",
    expected: "Toast the message verbatim (duplicate review, last-admin, …)",
  },
  {
    status: 429,
    code: "RATE_LIMITED",
    message: "Too many requests.",
    retryAfter: 45,
    expected: "Countdown from Retry-After; CTA disabled until 0",
  },
  {
    status: 500,
    code: "INTERNAL_ERROR",
    message: "Something went wrong on our side.",
    expected: "Segment error.tsx with Retry",
  },
  {
    status: 502,
    code: "AI_UPSTREAM_ERROR",
    message: "AI recommendations are temporarily unavailable.",
    expected: "Render data.products anyway + amber fallback banner",
  },
  {
    status: 503,
    code: "SERVICE_UNAVAILABLE",
    message: "The API is unreachable.",
    expected: "Retry card: service unreachable, retry",
  },
  {
    status: 0,
    code: "NETWORK_ERROR",
    message: "Cannot reach the PixelMart API.",
    expected: "Offline banner + Retry",
  },
];

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function describe(error: unknown): string {
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error);
}

export function VerifyPanel() {
  const [results, setResults] = useState<CheckResult[]>([]);
  const [running, setRunning] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    void runSmoke();
  }, []);

  async function runSmoke(): Promise<void> {
    setResults([]);
    setRunning(true);

    let unfilteredTotal = 0;

    const check = async (name: string, run: () => Promise<string>): Promise<void> => {
      try {
        const detail = await run();
        setResults((prev) => [...prev, { name, ok: true, detail }]);
      } catch (error) {
        setResults((prev) => [
          ...prev,
          { name, ok: false, detail: describe(error) },
        ]);
      }
    };

    const expectError = async (
      call: Promise<unknown>,
      status: number,
      code?: ErrorCode,
    ): Promise<string> => {
      try {
        await call;
      } catch (error) {
        assert(error instanceof ApiError, `expected ApiError, got ${describe(error)}`);
        assert(
          error.status === status,
          `expected status ${status}, got ${error.status}`,
        );
        if (code) {
          assert(error.code === code, `expected code ${code}, got ${error.code ?? "none"}`);
        }
        return `ApiError ${status}${error.code ? ` ${error.code}` : ""}`;
      }
      throw new Error(`expected ApiError ${status}, but the call succeeded`);
    };

    type ListData = { products: ProductSummary[]; pagination: Pagination };

    await check("GET /api/categories — full enum with labels", async () => {
      const { categories } = await apiGet<{
        categories: { value: string; label: string }[];
      }>("/api/categories");
      assert(categories.length >= 11, `expected ≥11 categories, got ${categories.length}`);
      assert(
        categories.every((c) => c.value && c.label),
        "every category needs value + label",
      );
      return `${categories.length} categories`;
    });

    await check("GET /api/products — default list + pagination meta", async () => {
      const { products, pagination } = await apiGet<ListData>("/api/products");
      assert(products.length > 0, "expected products on page 1");
      assert(
        products.length === Math.min(pagination.limit, pagination.total),
        `rows ${products.length} ≠ min(limit=${pagination.limit}, total=${pagination.total})`,
      );
      assert(
        pagination.totalPages === Math.ceil(pagination.total / pagination.limit),
        "totalPages = ceil(total / limit)",
      );
      assert(
        products.every((p) => p.status === "approved"),
        "only approved products are public",
      );
      unfilteredTotal = pagination.total;
      return `${pagination.total} approved products, page 1 of ${pagination.totalPages}`;
    });

    await check("GET /api/products — filters + sort + pagination compose", async () => {
      const page1 = await apiGet<ListData>(
        "/api/products?category=ui-kits&sort=price_asc&limit=2&page=1",
      );
      assert(
        page1.pagination.total <= unfilteredTotal,
        "filtered total ≤ unfiltered total",
      );
      assert(page1.products.length <= 2, "limit respected");
      assert(
        page1.products.every((p) => p.category === "ui-kits"),
        "category filter applied",
      );
      const prices = page1.products.map((p) => p.effectivePrice);
      for (let i = 1; i < prices.length; i++) {
        assert(prices[i - 1] <= prices[i], "effectivePrice ascending");
      }

      if (page1.pagination.total > page1.products.length) {
        const page2 = await apiGet<ListData>(
          "/api/products?category=ui-kits&sort=price_asc&limit=2&page=2",
        );
        assert(page2.pagination.page === 2, "page 2 requested");
        assert(
          page2.products.every((p) => p.category === "ui-kits"),
          "filters compose with pagination",
        );
        assert(
          !page2.products.some((p) =>
            page1.products.some((x) => x._id === p._id),
          ),
          "pages must not overlap",
        );
      }
      return `${page1.pagination.total} matches for category=ui-kits, price asc`;
    });

    await check("GET /api/products — q search matches across fields", async () => {
      const { products, pagination } = await apiGet<ListData>(
        "/api/products?q=dashboard",
      );
      assert(pagination.total >= 1, "expected at least one match for 'dashboard'");
      assert(
        products.every((p) =>
          [p.name, p.shortDescription, p.sellerName, ...p.tags]
            .join(" ")
            .toLowerCase()
            .includes("dashboard"),
        ),
        "every row matches the query",
      );
      return `${pagination.total} match(es)`;
    });

    await check("GET /api/products — invalid q / sort rejected with 400", async () => {
      const badQ = await expectError(
        apiGet("/api/products?q=a"),
        400,
        "VALIDATION_ERROR",
      );
      const badSort = await expectError(
        apiGet("/api/products?sort=cheap"),
        400,
        "VALIDATION_ERROR",
      );
      return `${badQ}; ${badSort}`;
    });

    await check("GET /api/products/featured — fixed 6", async () => {
      const { products } = await apiGet<{ products: ProductSummary[] }>(
        "/api/products/featured",
      );
      assert(products.length === 6, `expected 6 featured, got ${products.length}`);
      assert(
        products.every((p) => p.status === "approved"),
        "only approved products",
      );
      return "6 featured products";
    });

    await check("GET /api/products/trending — totalSales desc, limit respected", async () => {
      const { products } = await apiGet<{ products: ProductSummary[] }>(
        "/api/products/trending?limit=4",
      );
      assert(products.length <= 4, "limit respected");
      for (let i = 1; i < products.length; i++) {
        assert(
          products[i - 1].totalSales >= products[i].totalSales,
          "totalSales descending",
        );
      }
      return `${products.length} rows, top ${products[0]?.totalSales ?? 0} sales`;
    });

    await check("GET /api/products/by-ids — request order, ≤3 ids", async () => {
      const seed = await apiGet<ListData>("/api/products?limit=2");
      const ids = seed.products.map((p) => p._id);
      assert(ids.length === 2, "need two seed products");

      const { products } = await apiGet<{ products: ProductSummary[] }>(
        `/api/products/by-ids?ids=${ids.join(",")}`,
      );
      assert(products.length === 2, `expected 2, got ${products.length}`);
      assert(
        products[0]._id === ids[0] && products[1]._id === ids[1],
        "response keeps request order",
      );

      const tooMany = await expectError(
        apiGet("/api/products/by-ids?ids=a,b,c,d"),
        400,
        "VALIDATION_ERROR",
      );
      return `2 ids in order; ${tooMany}`;
    });

    await check("GET /api/products/{id} — detail + approved-only 404s", async () => {
      const seed = await apiGet<ListData>("/api/products?limit=1");
      const id = seed.products[0]._id;

      const { product } = await apiGet<{ product: ProductSummary & { fullDescription: string } }>(
        `/api/products/${id}`,
      );
      assert(product._id === id, "echoes the requested id");
      assert(product.fullDescription.length > 0, "fullDescription present");

      const missing = await expectError(
        apiGet("/api/products/000000000000000000000000"),
        404,
        "NOT_FOUND",
      );
      // Fixture pending product — proves non-approved detail404s (plan §13.3).
      const pending = await expectError(
        apiGet("/api/products/675f11aa2b3c4d5e6f7a8c16"),
        404,
        "NOT_FOUND",
      );
      return `detail ok; ${missing}; pending product ${pending}`;
    });

    await check("GET /api/products/{id}/reviews — public projection + pagination", async () => {
      // Fixture c01 has 2 active + 1 removed review — proves stripping.
      const data = await apiGet<{ reviews: Review[]; pagination: Pagination }>(
        "/api/products/675f11aa2b3c4d5e6f7a8c01/reviews",
      );
      assert(data.pagination.total === 2, `expected 2 active reviews, got ${data.pagination.total}`);
      assert(data.pagination.totalPages >= 0, "pagination present");
      assert(
        data.reviews.every((r) => r.status === "active"),
        "removed reviews never surface publicly",
      );
      assert(
        data.reviews.every((r) => !("buyerId" in r) && !("orderId" in r)),
        "public projection strips buyerId/orderId",
      );
      return `${data.pagination.total} active reviews`;
    });

    await check("GET /api/sellers/featured + /api/sellers/{id}", async () => {
      const { sellers } = await apiGet<{ sellers: SellerPublic[] }>(
        "/api/sellers/featured",
      );
      assert(sellers.length >= 3, `expected ≥3 sellers, got ${sellers.length}`);
      assert(
        sellers.every((s) => typeof s.productCount === "number"),
        "productCount present",
      );

      const detail = await apiGet<{
        seller: SellerPublic;
        products: ProductSummary[];
        pagination: Pagination;
      }>(`/api/sellers/${sellers[0]._id}`);
      assert(detail.seller._id === sellers[0]._id, "seller echoed");
      assert(
        detail.products.every((p) => p.status === "approved"),
        "only approved listings",
      );

      const missing = await expectError(
        apiGet("/api/sellers/000000000000000000000000"),
        404,
        "NOT_FOUND",
      );
      return `${sellers.length} sellers, detail ok, unknown ${missing}`;
    });

    await check("GET /api/reviews/featured — active only, ≥4", async () => {
      const { reviews } = await apiGet<{ reviews: Review[] }>(
        "/api/reviews/featured",
      );
      assert(reviews.length >= 4, `expected ≥4 featured reviews, got ${reviews.length}`);
      assert(
        reviews.every((r) => r.status === "active"),
        "removed review must not appear",
      );
      assert(
        reviews.every((r) => !("buyerId" in r)),
        "public projection strips buyerId",
      );
      return `${reviews.length} featured reviews`;
    });

    await check("GET /api/users/me — 401 for guests, profile for sessions", async () => {
      try {
        const { user } = await apiGet<{ user: { _id: string; role: string } }>(
          "/api/users/me",
        );
        assert(user._id, "session profile has an id");
        return `signed in as ${user.role}`;
      } catch (error) {
        assert(error instanceof ApiError, `expected ApiError, got ${describe(error)}`);
        assert(error.status === 401, `expected 401, got ${error.status}`);
        assert(error.code === "UNAUTHENTICATED", `expected UNAUTHENTICATED, got ${error.code ?? "none"}`);
        return "ApiError 401 UNAUTHENTICATED (no session)";
      }
    });

    await check("__mockError — forced 429 carries Retry-After", async () => {
      const detail = await expectError(
        apiGet("/api/products?__mockError=RATE_LIMITED"),
        429,
        "RATE_LIMITED",
      );
      try {
        await apiGet("/api/products?__mockError=RATE_LIMITED");
      } catch (error) {
        assert(error instanceof ApiError, "ApiError expected");
        assert(error.retryAfter === 30, `retryAfter=30, got ${error.retryAfter}`);
      }
      return detail;
    });

    await check("__mockError — NETWORK_ERROR surfaces as status 0", async () => {
      return expectError(
        apiGet("/api/products?__mockError=NETWORK_ERROR"),
        0,
        "NETWORK_ERROR",
      );
    });

    await check("Unknown mock route — honest 404 instead of silent data", async () => {
      const detail = await expectError(apiGet("/api/definitely-not-a-route"), 404, "NOT_FOUND");
      return detail;
    });

    setRunning(false);
  }

  const passed = results.filter((r) => r.ok).length;
  const failed = results.length - passed;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Development only
        </p>
        <h1 className="font-display text-2xl font-semibold">
          Contract &amp; error-map verification
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Every §13.1 error code rendered through <code className="font-mono">ErrorState</code>,
          plus a live smoke test of the mock API through the real{" "}
          <code className="font-mono">apiFetch</code> seam. Hidden in production.
        </p>
      </header>

      {/* ---------------------------------------------------------- *
       * 1. Error map gallery
       * ---------------------------------------------------------- */}
      <section aria-labelledby="error-map-heading" className="mt-10 space-y-4">
        <h2 id="error-map-heading" className="font-display text-lg font-semibold">
          1. Error map — every code renders its mapped UI
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {ERROR_SAMPLES.map((sample) => {
            const error = new ApiError(
              sample.status,
              sample.code,
              sample.message,
              sample.retryAfter !== undefined
                ? { retryAfter: sample.retryAfter }
                : undefined,
            );
            const presented = describeApiError(error);
            return (
              <div
                key={`${sample.status}-${sample.code}`}
                className="flex flex-col overflow-hidden rounded-md border border-border"
              >
                <div className="flex items-center justify-between gap-2 border-b border-border bg-surface-2 px-3 py-2">
                  <code className="font-mono text-xs font-semibold">{sample.code}</code>
                  <span className="font-mono text-xs text-muted-foreground">
                    HTTP {sample.status}
                  </span>
                </div>
                <p className="px-3 py-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">Expected: </span>
                  {sample.expected}
                </p>
                <p className="px-3 pb-1 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">Maps to: </span>
                  “{presented.title}” — {presented.description}
                  {presented.retryable ? " (retry offered)" : ""}
                </p>
                <div className="border-t border-border">
                  <ErrorState
                    error={error}
                    onRetry={presented.retryable ? () => undefined : undefined}
                  />
                </div>
              </div>
            );
          })}

          {/* Unknown thrown value still renders sane copy */}
          <div className="flex flex-col overflow-hidden rounded-md border border-border">
            <div className="flex items-center justify-between gap-2 border-b border-border bg-surface-2 px-3 py-2">
              <code className="font-mono text-xs font-semibold">non-API error</code>
              <span className="font-mono text-xs text-muted-foreground">thrown</span>
            </div>
            <p className="px-3 py-2 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">Expected: </span>
              generic copy, no stack trace
            </p>
            <div className="border-t border-border">
              <ErrorState error={new Error("fetch failed: getaddrinfo ENOTFOUND")} />
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- *
       * 2. Contract smoke
       * ---------------------------------------------------------- */}
      <section aria-labelledby="smoke-heading" className="mt-12 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="smoke-heading" className="font-display text-lg font-semibold">
              2. Contract smoke — mock endpoints via <code className="font-mono">apiFetch</code>
            </h2>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {running ? (
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  Running checks…
                </span>
              ) : (
                `${passed} passed, ${failed} failed`
              )}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void runSmoke()} disabled={running}>
            <RefreshCw aria-hidden="true" />
            Run again
          </Button>
        </div>

        <ol className="divide-y divide-border rounded-md border border-border">
          {results.map((result) => (
            <li key={result.name} className="flex items-start gap-3 px-4 py-3">
              {result.ok ? (
                <CheckCircle2
                  className="mt-0.5 size-4 shrink-0 text-success"
                  aria-hidden="true"
                />
              ) : (
                <XCircle
                  className="mt-0.5 size-4 shrink-0 text-destructive"
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-medium">
                  {result.name}{" "}
                  <span className="sr-only">{result.ok ? "— passed" : "— failed"}</span>
                </p>
                <p
                  className={`break-words font-mono text-xs ${
                    result.ok ? "text-muted-foreground" : "text-destructive"
                  }`}
                >
                  {result.detail}
                </p>
              </div>
            </li>
          ))}
          {running && results.length === 0 ? (
            <li className="px-4 py-3 text-sm text-muted-foreground">Starting…</li>
          ) : null}
        </ol>
      </section>
    </main>
  );
}
