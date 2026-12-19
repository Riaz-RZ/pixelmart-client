/**
 * Typed environment access (AGENTS §3) — the only place `process.env` is read.
 * Server-only secrets must never appear here; only NEXT_PUBLIC_* values.
 */
export const env = {
  /** Express API base URL */
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? "",
  /** Canonical frontend origin (metadata, OAuth callbacks) */
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  /** `1` = contract mock adapter while the backend is unimplemented (plan §5.2) */
  useMocks: process.env.NEXT_PUBLIC_USE_MOCKS === "1",
  /** ImgBB public key — browser uploads images straight to ImgBB (never via Express) */
  imgbbKey: process.env.NEXT_PUBLIC_IMGBB_API_KEY ?? "",
} as const;
