import { toNextJsHandler } from "better-auth/next-js";

import { auth } from "@/lib/auth";

/**
 * The ONLY route handler in this app (plan §4 structure rule 2):
 * Better Auth owns `/api/auth/*` — sign-up/in/out, session, Google OAuth,
 * the `/token` JWT mint and `/jwks` for Express.
 */
export const { GET, POST } = toNextJsHandler(auth.handler);
