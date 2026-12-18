import "server-only";

import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth, APIError } from "better-auth";
import { hashPassword } from "better-auth/crypto";
import { admin, jwt } from "better-auth/plugins";
import { MongoClient } from "mongodb";

/**
 * Better Auth server config (plan §7.1 / AGENTS §12).
 *
 * - `admin()` owns the `role` field (server-managed, clients can never set it).
 * - `jwt()` issues the API token + JWKS that Express verifies.
 * - `databaseHooks` is the privilege-escalation backstop: every signup is
 *   forced to `role: "buyer"`, `status: "active"` regardless of payload.
 * - Email verification / password reset stay OFF — the assignment forbids
 *   them. (`verification` exists only for OAuth state; see backend AGENTS §2,
 *   the approved 8-collection deviation.)
 *
 * Mounted at `/api/auth/[...all]` — the ONLY route handler in this app
 * (plan §4, structure rule 2).
 */

const mongoUri = process.env.DB_URI;
// Lazy so `next build` can evaluate this module without a database configured.
const client = mongoUri ? new MongoClient(mongoUri) : null;
const db = client?.db(process.env.DB_NAME ?? "pixelmart");

export const auth = betterAuth({
  database: db && client ? mongodbAdapter(db, { client }) : undefined,

  user: {
    additionalFields: {
      status: {
        type: "string",
        required: false,
        defaultValue: "active",
        input: false,
      },
      phone: { type: "string", required: false, input: false },
      bio: { type: "string", required: false, input: false },
      storeName: { type: "string", required: false, input: false },
      storeDescription: { type: "string", required: false, input: false },
    },
  },

  emailAndPassword: {
    enabled: true,
    // Plan §7.1: minimum 6 characters, enforced by better-auth itself.
    minPasswordLength: 6,
    password: {
      // better-auth 1.7 has no complexity options (only length), so the
      // uppercase/lowercase rule from plan §7.1 is enforced here instead:
      // `hash` runs on EVERY password set (sign-up, change, reset) before
      // the user is stored, and an APIError surfaces our message to the
      // client. Delegating to `hashPassword` keeps sign-in verification
      // (default `verifyPassword`) compatible.
      hash: async (password: string) => {
        if (!/(?=.*[a-z])(?=.*[A-Z])/.test(password)) {
          throw new APIError("BAD_REQUEST", {
            code: "WEAK_PASSWORD",
            message:
              "Password must contain at least one uppercase and one lowercase letter.",
          });
        }
        return hashPassword(password);
      },
    },
  },

  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },

  plugins: [admin(), jwt()],

  session: {
    cookieCache: {
      enabled: true,
      strategy: "jwt",
      maxAge: 7 * 24 * 60 * 60,
    },
  },

  databaseHooks: {
    user: {
      create: {
        // Privilege-escalation backstop (plan §7.1): whatever the payload
        // carries, every user is created as an unverified active buyer.
        before: async (user) => ({
          data: {
            ...user,
            emailVerified: false,
            role: "buyer",
            status: "active",
          },
        }),
      },
    },
  },
});
