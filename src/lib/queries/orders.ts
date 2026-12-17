import { useMutation, useQuery } from "@tanstack/react-query";

import { apiGet, apiPost } from "@/lib/api";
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
