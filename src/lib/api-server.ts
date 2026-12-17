import { notFound } from "next/navigation";
import { env } from "@/lib/config";
import type { ApiEnvelope, ApiErrorBody } from "@/types/api";

/**
 * Server-side read helper for Server Components (plan §5.3).
 * Same envelope parsing as `apiFetch`, no JWT — public routes only.
 * Authenticated server reads arrive with Phase 1 (`apiServerAuth`).
 */

export type ApiServerOptions = {
  /** Next.js ISR window in seconds; omitted = no-store. */
  revalidate?: number;
};

export async function apiServer<T>(
  path: string,
  opts: ApiServerOptions = {},
): Promise<T> {
  if (!env.apiUrl) {
    throw new Error("NEXT_PUBLIC_API_URL is not set.");
  }

  const res = await fetch(`${env.apiUrl}${path}`, {
    headers: { Accept: "application/json" },
    cache: opts.revalidate ? "force-cache" : "no-store",
    ...(opts.revalidate ? { next: { revalidate: opts.revalidate } } : {}),
  });

  // A product/seller the API refuses to expose is a real 404 page (plan §9).
  if (res.status === 404) notFound();

  let body: ApiEnvelope<T> | ApiErrorBody;
  try {
    body = (await res.json()) as ApiEnvelope<T> | ApiErrorBody;
  } catch {
    throw new Error(`Invalid response from ${path} (${res.status}).`);
  }

  if (!res.ok || !body.success) {
    throw new Error(body.message || `Request failed with status ${res.status}.`);
  }
  return body.data;
}
