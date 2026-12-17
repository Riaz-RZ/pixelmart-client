import { env } from "@/lib/config";

/**
 * In-memory API JWT cache (plan §7.2 / AGENTS §6).
 *
 * - Never persisted to localStorage or cookies — the session cookie is the
 *   only durable credential; this is a performance cache with a 30s buffer.
 * - All reads funnel through one in-flight promise so concurrent components
 *   never stampede the token endpoint.
 */

type TokenResponse = {
  token?: string;
  accessToken?: string;
  expiresAt?: number | string;
  expiresIn?: number;
};

let cached: string | null = null;
/** Epoch ms after which `cached` must be refreshed. */
let expiresAt = 0;
let inflight: Promise<string | null> | null = null;

/** Fallback lifetime when the endpoint doesn't report expiry (contract default: 15 min). */
const FALLBACK_TTL_MS = 15 * 60 * 1000;
const REFRESH_BUFFER_MS = 30 * 1000;

function parseExpiry(res: TokenResponse): number {
  if (typeof res.expiresAt === "number") return res.expiresAt;
  if (typeof res.expiresAt === "string") {
    const t = Date.parse(res.expiresAt);
    if (!Number.isNaN(t)) return t;
  }
  if (typeof res.expiresIn === "number") return Date.now() + res.expiresIn * 1000;
  return Date.now() + FALLBACK_TTL_MS;
}

async function mint(): Promise<string | null> {
  if (!env.apiUrl) return null;
  try {
    const res = await fetch(`${env.apiUrl}/api/auth/token`, {
      credentials: "include",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const raw = (await res.json()) as {
      token?: string;
      accessToken?: string;
      expiresAt?: number | string;
      expiresIn?: number;
      data?: {
        token?: string;
        accessToken?: string;
        expiresAt?: number | string;
        expiresIn?: number;
      };
    };
    // Accept both a flat token body and an enveloped `{ data: … }` body.
    const body: TokenResponse = raw.data && !raw.token && !raw.accessToken ? raw.data : raw;
    const token = body.token ?? body.accessToken;
    if (!token) return null;
    cached = token;
    expiresAt = parseExpiry(body);
    return cached;
  } catch {
    // Network failure: treat as "no token" — apiFetch surfaces NETWORK_ERROR itself.
    return null;
  }
}

/** Returns a valid JWT, minting one on demand. `null` = no session. */
export function getJwt(): Promise<string | null> {
  if (cached && Date.now() < expiresAt - REFRESH_BUFFER_MS) {
    return Promise.resolve(cached);
  }
  if (!inflight) {
    inflight = mint().finally(() => {
      inflight = null;
    });
  }
  return inflight;
}

/** Forces a fresh mint (called after a 401, plan §5.2 rule 6). */
export function refreshJwt(): Promise<string | null> {
  cached = null;
  expiresAt = 0;
  return getJwt();
}

/** Drops the cached token (sign-out, hard 401). */
export function clearJwt(): void {
  cached = null;
  expiresAt = 0;
}
