import { useMutation, useQuery } from "@tanstack/react-query";

import { apiGet, apiPost } from "@/lib/api";
import type { Pagination } from "@/types/api";
import type {
  BuyerStats,
  Order,
  OrderStatus,
} from "@/types/models";
import { queryKeys } from "@/lib/queries/keys";

export type CheckoutInput = {
  items: { productId: string; quantity: number }[];
  couponCode?: string;
};

export type CheckoutData = {
  order: {
    _id: string;
    orderNo: string;
    status: "pending";
    subtotal: number;
    discountTotal: number;
    total: number;
    currency: string;
    createdAt: string;
  };
  checkout: { url: string };
};

export function useCheckout() {
  return useMutation({
    mutationFn: (input: CheckoutInput) =>
      apiPost<CheckoutData>("/api/orders/checkout", input),
  });
}

export function usePaymentStatus(sessionId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.payments.status(sessionId),
    queryFn: () =>
      apiGet<{ recorded: boolean }>(
        `/api/payments/status?sessionId=${encodeURIComponent(sessionId)}`,
      ),
    enabled: enabled && Boolean(sessionId),
    refetchInterval: (query) =>
      query.state.data?.recorded ? false : 2500,
  });
}

export function useBuyerStats() {
  return useQuery({
    queryKey: queryKeys.users.stats,
    queryFn: () => apiGet<BuyerStats>("/api/users/me/stats"),
  });
}

export function useOrders(page = 1, status?: OrderStatus) {
  const search = new URLSearchParams({ page: String(page), limit: "10" });
  if (status) search.set("status", status);
  return useQuery({
    queryKey: queryKeys.orders.list({ page, limit: 10, status }),
    queryFn: () =>
      apiGet<{ orders: Order[]; pagination: Pagination }>(
        `/api/orders?${search.toString()}`,
      ),
  });
}

export function useOrderDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.orders.detail(id),
    queryFn: () =>
      apiGet<{ order: Order }>(
        `/api/orders/${encodeURIComponent(id)}`,
      ),
  });
}
