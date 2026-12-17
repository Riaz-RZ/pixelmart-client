import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiDelete, apiGet, apiPost } from "@/lib/api";
import { queryKeys } from "@/lib/queries/keys";
import type { ProductSummary } from "@/types/models";

export function useWishlist(enabled = true) {
  return useQuery({
    queryKey: queryKeys.users.wishlist,
    queryFn: () =>
      apiGet<{ products: ProductSummary[] }>("/api/users/me/wishlist"),
    enabled,
  });
}

export function useAddWishlist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (productId: string) =>
      apiPost<{ productIds: string[] }>("/api/users/me/wishlist", { productId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.wishlist });
    },
  });
}

export function useRemoveWishlist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (productId: string) =>
      apiDelete<{ productIds: string[] }>(
        `/api/users/me/wishlist/${encodeURIComponent(productId)}`,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.wishlist });
    },
  });
}
