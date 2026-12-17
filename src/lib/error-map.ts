import { ApiError } from "@/lib/api";

/**
 * Exhaustive error map (plan §13.1) — the single place that turns an
 * `ApiError` into what the user sees. Components never branch on status
 * codes themselves; they call `describeApiError` (or pass `error` to
 * `ErrorState`).
 *
 * Special flows that leave this module (handled by dedicated UI):
 * - `ACCOUNT_BLOCKED` → global dialog + `signOut()` (plan §13.3)
 * - `AI_UPSTREAM_ERROR` → caller renders `data.products` fallback + banner
 * - `RATE_LIMITED` (AI/checkout) → caller shows a live countdown from
 *   `retryAfter`; the copy below covers the static case
 */

export type ErrorPresentation = {
  title: string;
  /** What happened + what to do next — never raw codes or stack traces. */
  description: string;
  /** Whether offering a Retry makes sense for this failure. */
  retryable: boolean;
};

const GENERIC: ErrorPresentation = {
  title: "Something went wrong",
  description: "We couldn't complete that. Check your connection and try again.",
  retryable: true,
};

/** Sentence for a 429 with `Retry-After` (seconds). */
function rateLimitDescription(retryAfter?: number): string {
  return retryAfter && retryAfter > 0
    ? `You've hit the rate limit. Try again in ${retryAfter} seconds.`
    : "You've hit the rate limit. Wait a moment and try again.";
}

/**
 * Maps an error to its §13.1 presentation. Accepts `unknown` so any thrown
 * value (network `TypeError`, plain `Error`, API envelope failure) still
 * renders sane copy.
 */
export function describeApiError(error: unknown): ErrorPresentation {
  if (error instanceof ApiError) {
    const message = error.message;
    switch (error.code) {
      case "VALIDATION_ERROR":
        return {
          title: "Check the details",
          description: message || "Some fields aren't valid. Review them and try again.",
          retryable: false,
        };
      case "UNAUTHENTICATED":
        return {
          title: "Your session expired",
          description: "Sign in again to continue.",
          retryable: false,
        };
      case "FORBIDDEN":
        return {
          title: "You don't have access",
          description: "This action isn't available for your account.",
          retryable: false,
        };
      case "ACCOUNT_BLOCKED":
        return {
          title: "Account blocked",
          description:
            "This account has been blocked. Contact support if you think this is a mistake.",
          retryable: false,
        };
      case "NOT_FOUND":
        return {
          title: "Not found",
          description: "This item doesn't exist or is no longer available.",
          retryable: false,
        };
      case "CONFLICT":
        // 409 messages are user-facing (duplicate review, pending
        // application, last-admin) — toast them verbatim (§13.1).
        return {
          title: "Couldn't complete that",
          description:
            message || "Something changed while you were working — refresh and try again.",
          retryable: false,
        };
      case "RATE_LIMITED":
        return {
          title: "Too many requests",
          description: rateLimitDescription(error.retryAfter),
          retryable: true,
        };
      case "INTERNAL_ERROR":
        return {
          title: "Something went wrong",
          description: "The request failed on our side. Try again in a moment.",
          retryable: true,
        };
      case "AI_UPSTREAM_ERROR":
        return {
          title: "AI recommendations unavailable",
          description:
            "We couldn't reach the AI provider. Try again in a moment.",
          retryable: true,
        };
      case "SERVICE_UNAVAILABLE":
        return {
          title: "Service unreachable",
          description:
            "The PixelMart API can't be reached right now. Check your connection and retry.",
          retryable: true,
        };
      case "NETWORK_ERROR":
        return {
          title: "Connection problem",
          description:
            "We can't reach the PixelMart API. Check your connection and try again.",
          retryable: true,
        };
    }

    // Unknown/missing code (proxy HTML, future contract codes): branch on
    // the status so every §13.1 row still has sane copy.
    return presentationForStatus(error.status, message);
  }

  if (error instanceof Error && error.message) {
    return { ...GENERIC, description: error.message };
  }
  return GENERIC;
}

function presentationForStatus(status: number, message?: string): ErrorPresentation {
  switch (status) {
    case 400:
      return {
        title: "Check the details",
        description: message || "Some fields aren't valid. Review them and try again.",
        retryable: false,
      };
    case 401:
      return describeApiError(new ApiError(401, "UNAUTHENTICATED", message ?? ""));
    case 403:
      return describeApiError(new ApiError(403, "FORBIDDEN", message ?? ""));
    case 404:
      return describeApiError(new ApiError(404, "NOT_FOUND", message ?? ""));
    case 409:
      return describeApiError(new ApiError(409, "CONFLICT", message ?? ""));
    case 429:
      return describeApiError(new ApiError(429, "RATE_LIMITED", message ?? ""));
    case 500:
      return describeApiError(new ApiError(500, "INTERNAL_ERROR", message ?? ""));
    case 502:
      return describeApiError(new ApiError(502, "AI_UPSTREAM_ERROR", message ?? ""));
    case 503:
      return describeApiError(new ApiError(503, "SERVICE_UNAVAILABLE", message ?? ""));
    case 0:
      // Not necessarily NETWORK_ERROR (e.g. client-side CONFIG_ERROR) —
      // keep the real message when there is one.
      return {
        title: "Connection problem",
        description:
          message || "We can't reach the PixelMart API. Check your connection and try again.",
        retryable: true,
      };
    default:
      return {
        ...GENERIC,
        description: message || GENERIC.description,
        retryable: status >= 500,
      };
  }
}
