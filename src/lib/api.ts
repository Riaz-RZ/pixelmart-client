import { env } from "@/lib/config";
import { notifyAccountBlocked } from "@/lib/blocked";
import { clearJwtToken, getJwtToken } from "@/lib/jwt-token";
import type { ApiEnvelope, ApiErrorBody, ErrorCode } from "@/types/api";

/**
 * The single HTTP seam to Express (plan §5.2 / AGENTS §6).
 * Components never call `fetch` directly — they go through `apiGet/apiPost/…`
 * or the query hooks in `lib/queries/**`.
 */

export class ApiError extends Error {
  readonly status: number;
  readonly code?: ErrorCode;
  readonly data?: unknown;
  /** Populated from the `Retry-After` header on 429. */
  readonly retryAfter?: number;

  constructor(
    status: number,
    code: ErrorCode | undefined,
    message: string,
    opts?: { data?: unknown; retryAfter?: number },
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.data = opts?.data;
    this.retryAfter = opts?.retryAfter;
  }
}

export type ApiRequestInit = Omit<RequestInit, "body"> & {
  /** Serialized as JSON automatically. */
  body?: unknown;
  /** Internal: marks the single 401-retry attempt. */
  retried?: boolean;
};

/**
 * Client-fault statuses are deterministic — TanStack Query never retries
 * them (plan §6.4). Everything else (0 network, 408, 5xx) may retry.
 */
const CLIENT_FAULT_STATUSES: ReadonlySet<number> = new Set([
  400, 401, 403, 404, 409, 429,
]);

export function isClientFault(error: unknown): boolean {
  return error instanceof ApiError && CLIENT_FAULT_STATUSES.has(error.status);
}

async function toApiError(res: Response): Promise<ApiError> {
  let body: ApiErrorBody | undefined;
  try {
    body = (await res.json()) as ApiErrorBody;
  } catch {
    // Non-JSON error body (proxy/HTML) — fall through to defaults below.
  }
  const retryAfterHeader = res.headers.get("Retry-After");
  const retryAfter = retryAfterHeader ? Number(retryAfterHeader) : undefined;
  const error = new ApiError(
    res.status,
    body?.code,
    body?.message ?? `Request failed with status ${res.status}.`,
    {
      data: body?.data,
      retryAfter: Number.isFinite(retryAfter) ? retryAfter : undefined,
    },
  );
  // Plan §13.3: any `ACCOUNT_BLOCKED` anywhere raises the global dialog
  // (sign out → /login) — callers never handle it themselves.
  if (error.code === "ACCOUNT_BLOCKED") notifyAccountBlocked();
  return error;
}

async function request<T>(path: string, init: ApiRequestInit = {}): Promise<T> {
  const { body, headers, retried, ...rest } = init;
  const requestHeaders = new Headers(headers);
  requestHeaders.set("Accept", "application/json");
  if (body !== undefined) requestHeaders.set("Content-Type", "application/json");

  const jwt = await getJwtToken();
  if (jwt) requestHeaders.set("Authorization", `Bearer ${jwt}`);

  let res: Response;
  if (env.useMocks) {
    // Mock seam (plan §5.2): the contract adapter answers with real
    // `Response`s so the envelope/error parsing below stays single-path
    // (same fidelity as talking to Express). Dynamically imported so the
    // fixtures never load when `NEXT_PUBLIC_USE_MOCKS` is off.
    const { mockFetch } = await import("@/lib/mocks");
    res = await mockFetch(path, {
      method: rest.method ?? "GET",
      body,
      headers: requestHeaders,
    });
  } else {
    if (!env.apiUrl) {
      throw new ApiError(0, "CONFIG_ERROR", "NEXT_PUBLIC_API_URL is not set.");
    }
    try {
      res = await fetch(`${env.apiUrl}${path}`, {
        ...rest,
        headers: requestHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        cache: rest.cache ?? "no-store",
        // No `credentials: "include"`: this API is cross-origin
        // (NEXT_PUBLIC_API_URL) and authenticates with a Bearer JWT, never
        // cookies. Sending credentials would make the browser REQUIRE
        // `Access-Control-Allow-Credentials: true`, which the server
        // deliberately does not send (single exact origin, no cookies) —
        // every response would be blocked by CORS.
      });
    } catch {
      throw new ApiError(0, "NETWORK_ERROR", "Cannot reach the PixelMart API.");
    }
  }

  // 401: drop the cached JWT, mint a fresh one and retry exactly once
  // (plan §7.2 — a second 401 propagates; the caller redirects to login).
  if (res.status === 401 && !retried) {
    clearJwtToken();
    return request<T>(path, { ...init, retried: true });
  }

  if (!res.ok) throw await toApiError(res);

  const envelope = (await res.json()) as ApiEnvelope<T> | ApiErrorBody;
  if (!envelope.success) {
    const error = new ApiError(
      res.status,
      (envelope as ApiErrorBody).code,
      (envelope as ApiErrorBody).message,
      { data: (envelope as ApiErrorBody).data },
    );
    if (error.code === "ACCOUNT_BLOCKED") notifyAccountBlocked();
    throw error;
  }
  return envelope.data;
}

export function apiGet<T>(path: string, init?: ApiRequestInit) {
  return request<T>(path, { ...init, method: "GET" });
}

export function apiPost<T>(path: string, body?: unknown, init?: ApiRequestInit) {
  return request<T>(path, { ...init, method: "POST", body });
}

export function apiPatch<T>(path: string, body?: unknown, init?: ApiRequestInit) {
  return request<T>(path, { ...init, method: "PATCH", body });
}

export function apiDelete<T>(path: string, init?: ApiRequestInit) {
  return request<T>(path, { ...init, method: "DELETE" });
}
