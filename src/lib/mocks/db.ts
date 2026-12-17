import { ApiError } from "@/lib/api";
import type {
  Product,
  Review,
  SellerApplication,
  SellerPublic,
  User,
} from "@/types/models";
import { SEED_PRODUCTS, SEED_REVIEWS, SEED_USERS } from "@/lib/mocks/fixtures";

/**
 * In-memory mock database (plan §5.2 / R1). Seeded once per JS realm —
 * mutations (profile patches, reviews, orders added by later phases)
 * persist until reload, which is exactly the dev experience we want.
 *
 * Security note: this is a **development fixture**, not an authorization
 * layer — identity still comes only from the Better Auth-minted JWT, and
 * production enforcement stays with Express (AGENTS §5).
 */

export type MockDb = {
  users: User[];
  products: Product[];
  reviews: Review[];
  /** Seller applications (§6.6) — Phase 7 seeds pending fixtures. */
  applications: SellerApplication[];
  /** Profiles for callers that aren't fixture users (real signups). */
  dynamicUsers: Map<string, User>;
};

let db: MockDb | null = null;

export function getDb(): MockDb {
  if (!db) {
    db = {
      users: [...SEED_USERS],
      products: [...SEED_PRODUCTS],
      reviews: [...SEED_REVIEWS],
      applications: [],
      dynamicUsers: new Map(),
    };
  }
  return db;
}

/* ------------------------------------------------------------------ *
 * Identity — decoded from the bearer token's `sub` only.
 * ------------------------------------------------------------------ */

function decodeSub(headers: Headers): string | null {
  const auth = headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return null;

  try {
    const payload = auth.slice(7).split(".")[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const claims: unknown = JSON.parse(atob(padded));
    if (
      typeof claims === "object" &&
      claims !== null &&
      "sub" in claims &&
      typeof claims.sub === "string"
    ) {
      return claims.sub;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Resolves the caller from the JWT `sub`. Fixture users match by id;
 * anyone else (a real signup) synthesizes a profile — signup always
 * forces `role: "buyer"` server-side (plan §7.1), so that default is
 * correct for real accounts.
 */
export function resolveUser(headers: Headers): User | null {
  const sub = decodeSub(headers);
  if (!sub) return null;

  const store = getDb();
  const fixture = store.users.find((user) => user._id === sub);
  if (fixture) return fixture;

  const cached = store.dynamicUsers.get(sub);
  if (cached) return cached;

  const now = new Date().toISOString();
  const created: User = {
    _id: sub,
    name: "PixelMart user",
    email: "buyer@pixelmart.dev",
    role: "buyer",
    status: "active",
    image: null,
    phone: null,
    bio: null,
    storeName: null,
    storeDescription: null,
    wishlist: [],
    createdAt: now,
    updatedAt: now,
  };
  store.dynamicUsers.set(sub, created);
  return created;
}

/** Authenticated caller or the contract's 401/403 error path. */
export function requireUser(headers: Headers): User {
  const user = resolveUser(headers);
  if (!user) {
    throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
  }
  if (user.status === "blocked") {
    throw new ApiError(403, "ACCOUNT_BLOCKED", "This account has been blocked.");
  }
  return user;
}

/* ------------------------------------------------------------------ *
 * Shared validation / pagination helpers (contract §4.1/§4.5).
 * ------------------------------------------------------------------ */

export function validationError(message: string): ApiError {
  return new ApiError(400, "VALIDATION_ERROR", message);
}

/** §4.1 — `page ≥ 1`, `1 ≤ limit ≤ maxLimit` (default bound 50). */
export function parsePaging(
  query: URLSearchParams,
  defaultLimit: number,
  maxLimit = 50,
): { page: number; limit: number } {
  const pageRaw = query.get("page");
  const limitRaw = query.get("limit");
  const page = pageRaw === null ? 1 : Number(pageRaw);
  const limit = limitRaw === null ? defaultLimit : Number(limitRaw);

  if (!Number.isInteger(page) || page < 1) {
    throw validationError("page must be an integer greater than or equal to 1.");
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > maxLimit) {
    throw validationError(`limit must be an integer between 1 and ${maxLimit}.`);
  }
  return { page, limit };
}

/** §4.1 — `totalPages = ceil(total / limit)` (0 when empty). */
export function paginate<T>(
  items: T[],
  page: number,
  limit: number,
): { rows: T[]; total: number; totalPages: number } {
  const total = items.length;
  return {
    rows: items.slice((page - 1) * limit, page * limit),
    total,
    totalPages: Math.ceil(total / limit),
  };
}

/* ------------------------------------------------------------------ *
 * Projections — audience-specific field stripping (contract §5).
 * ------------------------------------------------------------------ */

/** §5.4 public projection: no `buyerId`, `orderId` or moderation fields. */
export function toPublicReview(review: Review): Review {
  const {
    _id,
    productId,
    productTitle,
    buyerName,
    buyerImage,
    rating,
    comment,
    status,
    createdAt,
    updatedAt,
  } = review;
  return {
    _id,
    productId,
    productTitle,
    buyerName,
    buyerImage,
    rating,
    comment,
    status,
    createdAt,
    updatedAt,
  };
}

/** Approved products belonging to a seller. */
export function approvedProductsOf(sellerId: string): Product[] {
  return getDb().products.filter(
    (product) => product.sellerId === sellerId && product.status === "approved",
  );
}

/** §6.9 store profile —404 when the user is missing or not a seller. */
export function toSellerPublic(
  seller: User | undefined,
  products: Product[],
): SellerPublic {
  if (!seller || seller.role !== "seller" || !seller.storeName) {
    throw new ApiError(404, "NOT_FOUND", "Seller not found.");
  }
  const own = products.filter(
    (product) => product.sellerId === seller._id && product.status === "approved",
  );
  const rated = own.filter((product) => product.rating.count > 0);
  const averageRating = rated.length
    ? Math.round(
        (rated.reduce((sum, product) => sum + product.rating.avg, 0) /
          rated.length) *
          10,
      ) / 10
    : null;

  return {
    _id: seller._id,
    name: seller.name,
    storeName: seller.storeName,
    storeDescription: seller.storeDescription,
    image: seller.image,
    bio: seller.bio,
    productCount: own.length,
    averageRating,
  };
}
