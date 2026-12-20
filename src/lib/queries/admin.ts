import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api";
import { queryKeys } from "@/lib/queries/keys";
import type { Pagination } from "@/types/api";
import type {
  AdminStats,
  Coupon,
  Order,
  OrderStatus,
  PaymentSummary,
  Product,
  ProductCategory,
  ProductStatus,
  Review,
  Role,
  SellerApplication,
  User,
  UserStatus,
} from "@/types/models";

export function useAdminStats() {
  return useQuery({
    queryKey: queryKeys.admin.stats,
    queryFn: () => apiGet<AdminStats>("/api/admin/stats"),
  });
}

export function useAdminUsers(params: {
  q?: string;
  role?: Role;
  status?: UserStatus;
  page?: number;
}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") search.set(key, String(value));
  });
  search.set("limit", "10");
  return useQuery({
    queryKey: queryKeys.admin.users(params),
    queryFn: () =>
      apiGet<{ users: User[]; pagination: Pagination }>(
        `/api/admin/users?${search.toString()}`,
      ),
  });
}

export function useAdminApplications(params: {
  status?: "pending" | "approved" | "rejected";
  page?: number;
}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) search.set(key, String(value));
  });
  search.set("limit", "10");
  return useQuery({
    queryKey: queryKeys.admin.applications(params),
    queryFn: () =>
      apiGet<{ applications: SellerApplication[]; pagination: Pagination }>(
        `/api/admin/seller-applications?${search.toString()}`,
      ),
  });
}

export function useAdminProducts(params: {
  q?: string;
  status?: ProductStatus;
  category?: ProductCategory;
  page?: number;
}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") search.set(key, String(value));
  });
  search.set("limit", "10");
  return useQuery({
    queryKey: queryKeys.admin.products(params),
    queryFn: () =>
      apiGet<{ products: Product[]; pagination: Pagination }>(
        `/api/admin/products?${search.toString()}`,
      ),
  });
}

export function useAdminOrders(params: { q?: string; status?: OrderStatus; page?: number }) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") search.set(key, String(value));
  });
  search.set("limit", "10");
  return useQuery({
    queryKey: queryKeys.admin.orders(params),
    queryFn: () =>
      apiGet<{ orders: Order[]; pagination: Pagination }>(
        `/api/admin/orders?${search.toString()}`,
      ),
  });
}

export function useAdminOrder(id: string) {
  return useQuery({
    queryKey: queryKeys.admin.order(id),
    queryFn: () => apiGet<{ order: Order }>(`/api/admin/orders/${id}`),
  });
}

export function useAdminPayments(params: { q?: string; status?: string; page?: number }) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") search.set(key, String(value));
  });
  search.set("limit", "10");
  return useQuery({
    queryKey: queryKeys.admin.payments(params),
    queryFn: () =>
      apiGet<{ payments: PaymentSummary[]; pagination: Pagination }>(
        `/api/admin/payments?${search.toString()}`,
      ),
  });
}

export function useAdminReviews(params: {
  status?: "active" | "removed";
  productId?: string;
  rating?: number;
  page?: number;
}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) search.set(key, String(value));
  });
  search.set("limit", "10");
  return useQuery({
    queryKey: queryKeys.admin.reviews(params),
    queryFn: () =>
      apiGet<{ reviews: Review[]; pagination: Pagination }>(
        `/api/admin/reviews?${search.toString()}`,
      ),
  });
}

function useAdminInvalidation() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.root });
  };
}

export function useApproveApplication() {
  const invalidate = useAdminInvalidation();
  return useMutation({
    mutationFn: (id: string) =>
      apiPatch<{ user: User }>(
        `/api/admin/seller-applications/${id}/approve`,
        {},
      ),
    onSuccess: invalidate,
  });
}

export function useRejectApplication() {
  const invalidate = useAdminInvalidation();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      apiPatch<{ user: User }>(
        `/api/admin/seller-applications/${id}/reject`,
        { reason },
      ),
    onSuccess: invalidate,
  });
}

export function useModerateProduct() {
  const invalidate = useAdminInvalidation();
  return useMutation({
    mutationFn: ({
      id,
      action,
      reason,
    }: {
      id: string;
      action: "approve" | "reject" | "archive" | "restore";
      reason?: string;
    }) =>
      action === "reject"
        ? apiPatch<{ product: Product }>(
            `/api/admin/products/${id}/reject`,
            { reason },
          )
        : apiPatch<{ product: Product }>(
            `/api/admin/products/${id}/${action}`,
            {},
          ),
    onSuccess: invalidate,
  });
}

export function useDeleteAdminProduct() {
  const invalidate = useAdminInvalidation();
  return useMutation({
    mutationFn: (id: string) =>
      apiDelete<{ deleted: boolean }>(`/api/admin/products/${id}`),
    onSuccess: invalidate,
  });
}

export function useChangeUserRole() {
  const invalidate = useAdminInvalidation();
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: Role }) =>
      apiPatch<{ user: User }>(`/api/admin/users/${id}/role`, { role }),
    onSuccess: invalidate,
  });
}

export function useChangeUserStatus() {
  const invalidate = useAdminInvalidation();
  return useMutation({
    mutationFn: ({
      id,
      status,
      reason,
    }: {
      id: string;
      status: UserStatus;
      /** Required (5–500) when blocking; ignored on unblock. */
      reason?: string;
    }) =>
      apiPatch<{ user: User }>(`/api/admin/users/${id}/status`, {
        status,
        ...(status === "blocked" && reason ? { reason } : {}),
      }),
    onSuccess: invalidate,
  });
}

export function useRemoveAdminReview() {
  const invalidate = useAdminInvalidation();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      apiDelete<{ review: Review }>(`/api/admin/reviews/${id}`, {
        body: { reason },
      }),
    onSuccess: invalidate,
  });
}

export function useRestoreAdminReview() {
  const invalidate = useAdminInvalidation();
  return useMutation({
    mutationFn: (id: string) =>
      apiPatch<{ review: Review }>(`/api/admin/reviews/${id}/restore`, {}),
    onSuccess: invalidate,
  });
}

/** Coupons are a plain array (no pagination) — contract §6.11. */
export function useAdminCoupons() {
  return useQuery({
    queryKey: queryKeys.admin.coupons,
    queryFn: () => apiGet<{ coupons: Coupon[] }>("/api/admin/coupons"),
  });
}

export function useCreateCoupon() {
  const invalidate = useAdminInvalidation();
  return useMutation({
    mutationFn: (body: {
      code: string;
      type: "percent" | "fixed";
      value: number;
      expiresAt: string;
      usageLimit: number;
      active?: boolean;
    }) => apiPost<{ coupon: Coupon }>("/api/admin/coupons", body),
    onSuccess: invalidate,
  });
}

export function useUpdateCoupon() {
  const invalidate = useAdminInvalidation();
  return useMutation({
    mutationFn: ({
      id,
      ...patch
    }: {
      id: string;
      code?: string;
      type?: "percent" | "fixed";
      value?: number;
      expiresAt?: string;
      usageLimit?: number;
      active?: boolean;
    }) => apiPatch<{ coupon: Coupon }>(`/api/admin/coupons/${id}`, patch),
    onSuccess: invalidate,
  });
}

export function useDeleteCoupon() {
  const invalidate = useAdminInvalidation();
  return useMutation({
    mutationFn: (id: string) =>
      apiDelete<{ deleted: boolean }>(`/api/admin/coupons/${id}`),
    onSuccess: invalidate,
  });
}
