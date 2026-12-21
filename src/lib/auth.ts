import "server-only";

import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth, APIError } from "better-auth";
import { hashPassword } from "better-auth/crypto";
import { admin, jwt } from "better-auth/plugins";
import { MongoClient, type Db } from "mongodb";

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
const dbName = process.env.DB_NAME ?? "pixelmart";

/**
 * Self-healing MongoDB connection (fixes the production sign-in 500s).
 *
 * The driver PERMANENTLY closes a MongoClient's topology when its first
 * connect attempt fails (`mongo_client.js` → `this.topology?.close()`), and
 * every later operation on that instance then throws MongoTopologyClosedError
 * until the function restarts. So one short Atlas blip during a cold start
 * used to poison this instance forever: login kept failing with fast 500s
 * long after Atlas recovered — only a redeploy helped (the Express server
 * never had this problem because it retries its connection on demand).
 *
 * `currentClient()` swaps a closed client for a fresh one on the NEXT
 * operation, so the instance heals itself as soon as the database is
 * reachable again — no redeploy, no user action.
 */
let liveClient: MongoClient | null = null;

/** Reads the driver's internal topology state (validated against mongodb@7.10). */
function isClosed(candidate: MongoClient): boolean {
  const state = (candidate as unknown as { topology?: { s?: { state?: string } } })
    .topology?.s?.state;
  return state === "closing" || state === "closed";
}

function currentClient(): MongoClient {
  if (!mongoUri) throw new Error("DB_URI is not configured");
  if (!liveClient || isClosed(liveClient)) {
    liveClient = new MongoClient(mongoUri, {
      // Same budget as the Express server: fail (and retry on the next
      // request) within the function's time limit instead of hanging 30s.
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
    });
  }
  return liveClient;
}

/**
 * The adapter captures `db`/`client` ONCE at boot, so plain objects would
 * freeze a dead connection in place. These proxies re-resolve the healthy
 * client on every property access — invisible to Better Auth, which only
 * ever calls `db.collection(...)` and `client.startSession()` per operation.
 */
function live<T extends object>(pick: () => T): T {
  return new Proxy({} as T, {
    get(_target, property) {
      const real = pick();
      const value = Reflect.get(real as object, property);
      return typeof value === "function" ? value.bind(real) : value;
    },
  });
}

// Lazy so `next build` can evaluate this module without a database configured.
const client = mongoUri ? live<MongoClient>(() => currentClient()) : null;
const db = mongoUri ? live<Db>(() => currentClient().db(dbName)) : null;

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
