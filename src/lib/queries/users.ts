import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiGet, apiPatch, apiPost } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { queryKeys } from "@/lib/queries/keys";
import type { SellerApplication, User } from "@/types/models";

/** `GET /api/seller-applications/me` response (contract §6.6). */
export type ApplicationStatusData = {
  application: SellerApplication | { status: "none" };
};

/**
 * Own seller-application status. Disabled unless a buyer session exists —
 * guests and seller/admin never see the "Sell" CTA's pending state.
 */
export function useSellerApplication(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.users.application,
    queryFn: () => apiGet<ApplicationStatusData>("/api/seller-applications/me"),
    enabled,
    staleTime: 60_000,
  });
}

/** Whether the application should hide the navbar "Sell" CTA (ROUTE_MAP §10). */
export function applicationHidesSellCta(
  application: ApplicationStatusData["application"] | undefined,
): boolean {
  return application?.status === "pending" || application?.status === "approved";
}

export type SellerApplicationInput = {
  storeName: string;
  storeDescription: string;
  website?: string;
  motivation?: string;
};

export function useSubmitSellerApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SellerApplicationInput) =>
      apiPost<{ application: SellerApplication }>(
        "/api/seller-applications",
        input,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.users.application,
      });
    },
  });
}

/** Own profile — `GET /api/users/me` (contract §6.3). */
export function useProfile() {
  return useQuery({
    queryKey: queryKeys.users.me,
    queryFn: () => apiGet<{ user: User }>("/api/users/me"),
    staleTime: 60_000,
  });
}

/** Allowlisted profile patch (server drops everything else — plan §6.5). */
export type ProfilePatch = {
  name?: string;
  phone?: string;
  bio?: string;
  image?: string;
};

/**
 * `PATCH /api/users/me`. The fresh user lands straight in the query cache
 * and the Better Auth session is refetched with `disableCookieCache` so the
 * navbar reflects the change too (ROUTE_MAP §7).
 */
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: ProfilePatch) =>
      apiPatch<{ user: User }>("/api/users/me", patch),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.users.me, data);
      void authClient.getSession({ query: { disableCookieCache: true } });
    },
  });
}
