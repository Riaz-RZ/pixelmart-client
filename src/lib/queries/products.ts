import { useQuery } from "@tanstack/react-query";

import { apiGet } from "@/lib/api";
import { queryKeys, type ProductListParams } from "@/lib/queries/keys";
import type { Pagination } from "@/types/api";
import type { Product, ProductSummary, Review } from "@/types/models";

export type ProductListData = {
  products: ProductSummary[];
  pagination: Pagination;
};

export type ProductDetailData = { product: Product };
export type ProductReviewsData = {
  reviews: Review[];
  pagination: Pagination;
};

function buildProductQuery(params: ProductListParams) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") search.set(key, String(value));
  });
  const query = search.toString();
  return query ? `/api/products?${query}` : "/api/products";
}

export function useProducts(params: ProductListParams) {
  return useQuery({
    queryKey: queryKeys.products.list(params),
    queryFn: () => apiGet<ProductListData>(buildProductQuery(params)),
    staleTime: 60_000,
  });
}

export function useProductDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.product.detail(id),
    queryFn: () => apiGet<ProductDetailData>(`/api/products/${id}`),
  });
}

export function useProductReviews(
  id: string,
  params: { page?: number; limit?: number; sort?: "newest" | "oldest" | "rating_desc" } = {},
) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) search.set(key, String(value));
  });
  const query = search.toString();

  return useQuery({
    queryKey: queryKeys.product.reviews(id, params),
    queryFn: () =>
      apiGet<ProductReviewsData>(
        `/api/products/${id}/reviews${query ? `?${query}` : ""}`,
      ),
  });
}
