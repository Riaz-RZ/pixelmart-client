"use client";

import { useQueries } from "@tanstack/react-query";

import { apiGet } from "@/lib/api";
import { queryKeys } from "@/lib/queries/keys";
import type { ProductSummary } from "@/types/models";
import { useCartStore } from "@/store/cart";

export function useCartHydration() {
  const lines = useCartStore((state) => state.lines);
  const chunks: string[][] = [];

  for (let index = 0; index < lines.length; index += 3) {
    chunks.push(lines.slice(index, index + 3).map((line) => line.productId));
  }

  const queries = useQueries({
    queries: chunks.map((ids) => ({
      queryKey: queryKeys.products.byIds(ids),
      queryFn: () =>
        apiGet<{ products: ProductSummary[] }>(
          `/api/products/by-ids?ids=${ids.join(",")}`,
        ),
      staleTime: 60_000,
    })),
  });

  const products = queries.flatMap(
    (query) => query.data?.products ?? [],
  );
  const isLoading = queries.some((query) => query.isLoading);
  const error = queries.find((query) => query.error)?.error;
  const availableIds = new Set(products.map((product) => product._id));
  const unavailable = isLoading
    ? []
    : lines.filter((line) => !availableIds.has(line.productId));

  return { lines, products, isLoading, error, unavailable };
}
