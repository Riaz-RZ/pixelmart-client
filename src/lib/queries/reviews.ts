import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api";
import { queryKeys } from "@/lib/queries/keys";
import type { Pagination } from "@/types/api";
import type { Rating, Review } from "@/types/models";

export function useMyReviews(page = 1) {
  return useQuery({
    queryKey: queryKeys.reviews.me({ page, limit: 10 }),
    queryFn: () =>
      apiGet<{ reviews: Review[]; pagination: Pagination }>(
        `/api/reviews/me?page=${page}&limit=10`,
      ),
  });
}

export function useCreateReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      productId: string;
      rating: 1 | 2 | 3 | 4 | 5;
      comment: string;
    }) =>
      apiPost<{ review: Review; productRating: Rating }>("/api/reviews", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.reviews.root });
    },
  });
}

export function useUpdateReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: { rating?: 1 | 2 | 3 | 4 | 5; comment?: string };
    }) =>
      apiPatch<{ review: Review }>(`/api/reviews/${id}`, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.reviews.root });
    },
  });
}

export function useDeleteReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiDelete<{ deleted: boolean }>(`/api/reviews/${id}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.reviews.root });
    },
  });
}
