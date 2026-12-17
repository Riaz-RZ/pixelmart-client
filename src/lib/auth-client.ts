import { createAuthClient } from "better-auth/react";
import {
  adminClient,
  inferAdditionalFields,
  jwtClient,
} from "better-auth/client/plugins";

import type { auth } from "@/lib/auth";

/**
 * Better Auth browser client (plan §7.5 / AGENTS §12).
 *
 * Same-origin by default — no `baseURL`: `/api/auth/*` is mounted on THIS
 * app (plan §4 rule 2), so the session cookie and `/token` mint never leave
 * the domain.
 *
 * - `adminClient()` exposes the `role` field to the client (read-only UX;
 *   the server owns it — AGENTS §5).
 * - `jwtClient()` exposes `authClient.$fetch("/token")` for the API JWT.
 */
export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<typeof auth>(), adminClient(), jwtClient()],
});

export const { signIn, signUp, signOut, useSession } = authClient;
