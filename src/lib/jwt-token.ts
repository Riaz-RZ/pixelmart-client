import { authClient } from "@/lib/auth-client";

/**
 * In-memory API JWT cache (plan §7.2 / AGENTS §6).
 *
 * - Mint: same-origin `GET /api/auth/token` via `authClient.$fetch` — the
 *   session cookie is the only durable credential; this cache is never
 *   persisted to localStorage or cookies.
 * - `exp` is decoded from the JWT itself; refresh happens 30s before expiry.
 * - One in-flight request at a time (concurrent components never stampede).
 * - `clearJwtToken()` bumps the state version so any in-flight mint from a
 *   previous auth state is discarded (sign-out, hard 401).
 */

const TOKEN_EXPIRY_BUFFER_MS = 30_000;
/**
 * "No session" is cached this long so guest pages don't stampede
 * `GET /api/auth/token` with one 401 per API call. Any auth-state change
 * (`clearJwtToken`, sign-out, hard 401) drops it immediately, and a
 * sign-in after the window simply mints fresh.
 */
const NO_SESSION_TTL_MS = 5_000;

let cachedToken: { value: string; expiresAt: number } | null = null;
let tokenRequest: Promise<string | null> | null = null;
let authStateVersion = 0;
let noSessionUntil = 0;

/** Decodes `exp` (seconds) from the JWT payload. Throws on a malformed token. */
function getTokenExpiration(token: string): number {
  const payload = token.split(".")[1];
  if (!payload) throw new Error("The auth server returned an invalid JWT.");

  const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
  const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");

  let claims: unknown;
  try {
    claims = JSON.parse(atob(paddedBase64));
  } catch {
    throw new Error("The auth server returned an invalid JWT.");
  }

  if (
    typeof claims !== "object" ||
    claims === null ||
    !("exp" in claims) ||
    typeof claims.exp !== "number"
  ) {
    throw new Error("The auth server returned a JWT without an expiry.");
  }

  return claims.exp * 1000;
}

async function requestJwtToken(version: number): Promise<string | null> {
  const { data, error } = await authClient.$fetch<{ token: string }>(
    "/token",
    { method: "GET" },
  );

  if (error) {
    // No session — "not signed in", not a failure. Cached briefly so
    // guests don't fire one 401 per API call; skipped if the auth state
    // changed while this mint was in flight.
    if (error.status === 401) {
      if (version === authStateVersion) {
        noSessionUntil = Date.now() + NO_SESSION_TTL_MS;
      }
      return null;
    }
    throw new Error(error.message || "Failed to retrieve an API token.");
  }
  if (!data?.token) {
    throw new Error("The auth server did not return an API token.");
  }

  const expiresAt = getTokenExpiration(data.token);
  if (expiresAt <= Date.now()) {
    throw new Error("The auth server returned an expired API token.");
  }

  // The auth state changed while the mint was in flight — discard it.
  if (version !== authStateVersion) return null;

  if (expiresAt > Date.now() + TOKEN_EXPIRY_BUFFER_MS) {
    cachedToken = { value: data.token, expiresAt };
  }

  return data.token;
}

/** Returns a valid API JWT, minting one on demand. `null` = no session. */
export async function getJwtToken(
  opts: { force?: boolean } = {},
): Promise<string | null> {
  // Server components never hold a session cookie of their own.
  if (typeof window === "undefined") return null;

  if (
    cachedToken &&
    cachedToken.expiresAt > Date.now() + TOKEN_EXPIRY_BUFFER_MS
  ) {
    return cachedToken.value;
  }
  // `force` skips the no-session cache — used right after sign-in/sign-up,
  // when the session cookie just changed and the cache is stale by def.
  if (!opts.force && Date.now() < noSessionUntil) return null;

  const request = tokenRequest ?? requestJwtToken(authStateVersion);
  tokenRequest = request;

  try {
    return await request;
  } finally {
    if (tokenRequest === request) tokenRequest = null;
  }
}

/** Drops the cached token and invalidates in-flight mints (sign-out / 401). */
export function clearJwtToken(): void {
  authStateVersion += 1;
  cachedToken = null;
  tokenRequest = null;
  noSessionUntil = 0;
}
