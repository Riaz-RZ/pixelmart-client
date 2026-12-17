"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { isClientFault } from "@/lib/api";

/**
 * TanStack Query root (plan §6.4): staleTime 60s, gcTime 5min (library
 * default), 4xx client faults never retried, transient failures retried
 * twice. Window-focus refetch is off globally — tables opt in per-query
 * only where wanted; the payment poller opts in explicitly (Phase 5).
 */
export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(createQueryClient);

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => !isClientFault(error) && failureCount < 2,
      },
    },
  });
}
