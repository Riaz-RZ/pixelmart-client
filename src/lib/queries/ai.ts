import { useQuery } from "@tanstack/react-query";

import { apiPost } from "@/lib/api";
import { queryKeys } from "@/lib/queries/keys";
import type { ProductSummary } from "@/types/models";

/** Contract §6.16 success payload (and the 502 fallback `data` shape). */
export type RecommendationData = {
  source: "ai" | "fallback";
  products: ProductSummary[];
  /** Provider-generated, plain text, optional. */
  explanation?: string;
};

/**
 * POST /api/ai/recommendations — fires only once a query is submitted
 * (`enabled`), keyed by the submitted text so re-asking the same question
 * serves from cache (staleTime 60s).
 *
 * `retry: false` on purpose: a 502 already carries fallback products, so
 * retrying would only delay the banner the user is waiting for (plan §13.1 —
 * the default retry policy would otherwise re-hit the provider twice).
 */
export function useRecommendations(query: string) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: queryKeys.ai.recommendations(trimmed),
    queryFn: () =>
      apiPost<RecommendationData>("/api/ai/recommendations", {
        query: trimmed,
        limit: 6,
      }),
    enabled: trimmed.length >= 2,
    staleTime: 60_000,
    retry: false,
  });
}
