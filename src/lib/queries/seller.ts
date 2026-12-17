import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api";
import { queryKeys } from "@/lib/queries/keys";
import type { Pagination } from "@/types/api";
import type {
  Product,
  ProductStatus,
  SellerEarnings,
  SellerSale,
  SellerStats,
} from "@/types/models";

export function useSellerStats() {
  return useQuery({
    queryKey: queryKeys.seller.stats,
    queryFn: () => apiGet<SellerStats>("/api/seller/stats"),
  });
}

export function useSellerProducts(params: {
  page?: number;
  status?: ProductStatus;
  q?: string;
  sort?: "newest" | "price_asc" | "price_desc" | "best_selling" | "rating";
}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") search.set(key, String(value));
  });
  search.set("limit", "10");
  return useQuery({
    queryKey: queryKeys.seller.products(params),
    queryFn: () =>
      apiGet<{ products: Product[]; pagination: Pagination }>(
        `/api/seller/products?${search.toString()}`,
      ),
  });
}

export function useSellerProduct(id: string) {
  return useQuery({
    queryKey: queryKeys.seller.product(id),
    queryFn: () =>
      apiGet<{ product: Product }>(`/api/seller/products/${id}`),
  });
}

export function useCreateSellerProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiPost<{ product: Product }>("/api/seller/products", body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.seller.root });
    },
  });
}

export function useUpdateSellerProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: string;
      body: Record<string, unknown>;
    }) =>
      apiPatch<{ product: Product }>(`/api/seller/products/${id}`, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.seller.root });
    },
  });
}

export function useDeleteSellerProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiDelete<{ product?: Product; deleted?: boolean }>(
        `/api/seller/products/${id}`,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.seller.root });
    },
  });
}

export function useSellerSales(page = 1, from?: string, to?: string) {
  const search = new URLSearchParams({ page: String(page), limit: "10" });
  if (from) search.set("from", from);
  if (to) search.set("to", to);
  return useQuery({
    queryKey: ["seller", "sales", { page, from, to }] as const,
    queryFn: () =>
      apiGet<{ sales: SellerSale[]; pagination: Pagination }>(
        `/api/seller/sales?${search.toString()}`,
      ),
  });
}

export function useSellerEarnings(page = 1) {
  return useQuery({
    queryKey: ["seller", "earnings", page] as const,
    queryFn: () =>
      apiGet<
        SellerEarnings & { pagination: Pagination }
      >(`/api/seller/earnings?page=${page}&limit=10`),
  });
}
