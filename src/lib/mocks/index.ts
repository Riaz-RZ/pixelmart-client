import { ApiError } from "@/lib/api";
import { mockRoutes, type MockCtx, type MockRoute } from "@/lib/mocks/routes";
import type { ApiErrorBody, ErrorCode } from "@/types/api";

/**
 * Contract mock adapter (plan §5.2 / R1): answers with real `Response`s so
 * `apiFetch`/`apiServer` envelope + error parsing stays single-path — call
 * sites cannot tell mock from Express, and swapping `NEXT_PUBLIC_USE_MOCKS`
 * to `0` is the only change needed when the backend exists.
 *
 * Dev affordance: any mock URL may carry `__mockError=<code|status>` to
 * force a §4.3 error (429 includes `Retry-After`; `NETWORK_ERROR`/`0`
 * throws directly since no Response can carry status 0). The `/dev/verify`
 * harness uses it to prove every error code renders its mapped UI.
 */

export type MockFetchRequest = {
  method?: string;
  /** Already-serialized request body (api.ts JSON-stringifies only for real fetch). */
  body?: unknown;
  headers?: Headers;
};

type Match = { route: MockRoute; params: Record<string, string> };

function matchRoute(method: string, pathname: string): Match | null {
  const segments = pathname.split("/").filter(Boolean);

  for (const route of mockRoutes) {
    if (route.method !== method) continue;
    const patternSegments = route.pattern.split("/").filter(Boolean);
    if (patternSegments.length !== segments.length) continue;

    const params: Record<string, string> = {};
    let matched = true;
    for (let i = 0; i < patternSegments.length; i++) {
      const pattern = patternSegments[i];
      const segment = segments[i];
      if (pattern.startsWith(":")) {
        params[pattern.slice(1)] = decodeURIComponent(segment);
      } else if (pattern !== segment) {
        matched = false;
        break;
      }
    }
    if (matched) return { route, params };
  }
  return null;
}

/* ------------------------------------------------------------------ *
 * Forced errors (`__mockError`) — dev/testing affordance.
 * ------------------------------------------------------------------ */

const STATUS_BY_CODE: Record<string, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  ACCOUNT_BLOCKED: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  AI_UPSTREAM_ERROR: 502,
  SERVICE_UNAVAILABLE: 503,
  NETWORK_ERROR: 0,
};

const CODE_BY_STATUS: Record<number, ErrorCode> = {
  400: "VALIDATION_ERROR",
  401: "UNAUTHENTICATED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  429: "RATE_LIMITED",
  500: "INTERNAL_ERROR",
  502: "AI_UPSTREAM_ERROR",
  503: "SERVICE_UNAVAILABLE",
};

/** Realistic copy so forced errors exercise the same copy path as real ones. */
const FORCED_MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: "price must be between 0 and 9999.",
  UNAUTHENTICATED: "Sign in to continue.",
  FORBIDDEN: "You don't have access to this resource.",
  ACCOUNT_BLOCKED: "This account has been blocked.",
  NOT_FOUND: "Product not found.",
  CONFLICT: "You've already reviewed this product.",
  RATE_LIMITED: "Too many requests — slow down.",
  INTERNAL_ERROR: "Something went wrong on our side.",
  AI_UPSTREAM_ERROR: "The AI provider failed.",
  SERVICE_UNAVAILABLE: "The API is unreachable.",
  NETWORK_ERROR: "Cannot reach the PixelMart API.",
};

function forcedError(value: string): ApiError {
  const token = value.toUpperCase();

  const status = STATUS_BY_CODE[token];
  if (status !== undefined) {
    // `ErrorCode` accepts any string (contract codes + future ones), so
    // the known key needs no cast.
    return new ApiError(
      status,
      token,
      FORCED_MESSAGES[token] ?? "Forced mock error.",
      status === 429 ? { retryAfter: 30 } : undefined,
    );
  }

  const numeric = Number(token);
  if (Number.isInteger(numeric) && numeric >= 400 && numeric <= 599) {
    const code = CODE_BY_STATUS[numeric];
    return new ApiError(
      numeric,
      code,
      code ? (FORCED_MESSAGES[code] ?? "Forced mock error.") : `Request failed with status ${numeric}.`,
      numeric === 429 ? { retryAfter: 30 } : undefined,
    );
  }

  return new ApiError(
    400,
    "VALIDATION_ERROR",
    "__mockError must be a known error code or an HTTP status (400–599).",
  );
}

/* ------------------------------------------------------------------ *
 * Entry point.
 * ------------------------------------------------------------------ */

function jsonResponse(
  status: number,
  body: unknown,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...extraHeaders },
  });
}

function errorResponse(error: ApiError): Response {
  const body: ApiErrorBody = { success: false, message: error.message };
  if (error.code !== undefined) body.code = error.code;
  if (error.data !== undefined) body.data = error.data;

  const headers: Record<string, string> = {};
  if (error.retryAfter !== undefined) headers["Retry-After"] = String(error.retryAfter);
  return jsonResponse(Math.max(error.status, 400), body, headers);
}

/**
 * Serves a mock API request. Returns a `Response` in every success/error
 * case except `NETWORK_ERROR`-style status 0, which must throw (a Response
 * cannot carry status 0 — same as a real socket failure).
 */
export async function mockFetch(
  path: string,
  init: MockFetchRequest = {},
): Promise<Response> {
  const url = new URL(path, "http://mock.local");
  const method = (init.method ?? "GET").toUpperCase();
  const pathname = url.pathname.replace(/\/+$/, "") || "/";

  const forced = url.searchParams.get("__mockError");
  if (forced) {
    const error = forcedError(forced);
    if (error.status === 0) throw error;
    return errorResponse(error);
  }

  const match = matchRoute(method, pathname);
  if (!match) {
    return jsonResponse(404, {
      success: false,
      message: `Mock route not implemented: ${method} ${pathname}`,
      code: "NOT_FOUND",
    } satisfies ApiErrorBody);
  }

  const ctx: MockCtx = {
    params: match.params,
    query: url.searchParams,
    body: init.body,
    headers: init.headers ?? new Headers(),
  };

  try {
    const result = await match.route.handler(ctx);
    return jsonResponse(
      result.status ?? 200,
      { success: true, message: result.message ?? "OK", data: result.data },
      result.headers,
    );
  } catch (error) {
    if (error instanceof ApiError) return errorResponse(error);
    throw error; // genuine bug — surface it instead of masking it
  }
}
