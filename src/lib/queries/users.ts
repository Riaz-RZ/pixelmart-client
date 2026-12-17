import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiGet, apiPost } from "@/lib/api";
import { queryKeys } from "@/lib/queries/keys";
import type { SellerApplication } from "@/types/models";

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
