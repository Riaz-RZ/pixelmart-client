import { env } from "@/lib/config";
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

async function toApiError(res: Response): Promise<ApiError> {
  let body: ApiErrorBody | undefined;
  try {
    body = (await res.json()) as ApiErrorBody;
  } catch {
    // Non-JSON error body (proxy/HTML) — fall through to defaults below.
  }
  const retryAfterHeader = res.headers.get("Retry-After");
  const retryAfter = retryAfterHeader ? Number(retryAfterHeader) : undefined;
  return new ApiError(
    res.status,
    body?.code,
    body?.message ?? `Request failed with status ${res.status}.`,
    {
      data: body?.data,
      retryAfter: Number.isFinite(retryAfter) ? retryAfter : undefined,
    },
  );
}

async function request<T>(path: string, init: ApiRequestInit = {}): Promise<T> {
  if (env.useMocks) {
    // Mock seam (plan §5.2): the contract mock adapter lands with the data
    // phase. Until then, fail loudly instead of silently hitting a backend
    // that may not exist yet.
    throw new ApiError(
      0,
      "MOCKS_NOT_IMPLEMENTED",
      "NEXT_PUBLIC_USE_MOCKS=1, but the mock adapter ships in a later phase.",
    );
  }
  if (!env.apiUrl) {
    throw new ApiError(0, "CONFIG_ERROR", "NEXT_PUBLIC_API_URL is not set.");
  }

  const { body, headers, retried, ...rest } = init;
  const requestHeaders = new Headers(headers);
  requestHeaders.set("Accept", "application/json");
  if (body !== undefined) requestHeaders.set("Content-Type", "application/json");

  const jwt = await getJwtToken();
  if (jwt) requestHeaders.set("Authorization", `Bearer ${jwt}`);

  let res: Response;
  try {
    res = await fetch(`${env.apiUrl}${path}`, {
      ...rest,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: rest.cache ?? "no-store",
      credentials: "include",
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Cannot reach the PixelMart API.");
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
    throw new ApiError(
      res.status,
      (envelope as ApiErrorBody).code,
      (envelope as ApiErrorBody).message,
      { data: (envelope as ApiErrorBody).data },
    );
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
