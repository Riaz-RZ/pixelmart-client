import { ApiError } from "@/lib/api";
import {
  CATALOG_SORTS,
  CATEGORIES,
  DEFAULT_PAGE_SIZES,
  REVIEW_SORTS,
} from "@/lib/constants";
import {
  approvedProductsOf,
  getDb,
  paginate,
  parsePaging,
  requireUser,
  toPublicReview,
  toSellerPublic,
  validationError,
} from "@/lib/mocks/db";
import type {
  CatalogSort,
  Product,
  ReviewSort,
} from "@/types/models";

/**
 * Contract mock route table (plan §5.2). Handlers return `data` (or throw
 * `ApiError`) — `mockFetch` wraps successes in the envelope and failures in
 * the §4.3 error body, so call sites can't tell mock from Express.
 *
 * Literal routes are listed before `:param` routes on purpose (matching is
 * first-hit). Phases add their endpoints here: seller (§6.14), admin
 * (§6.15), AI (§6.16), orders/checkout (§6.10) land with their UI.
 */

export type MockCtx = {
  params: Record<string, string>;
  query: URLSearchParams;
  body: unknown;
  headers: Headers;
};

export type MockResult = {
  data: unknown;
  status?: number;
  message?: string;
  headers?: Record<string, string>;
};

export type MockRoute = {
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  /** `:name` segments capture into `ctx.params`. */
  pattern: string;
  handler: (ctx: MockCtx) => MockResult | Promise<MockResult>;
};

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;
const CATEGORY_VALUES = new Set<string>(CATEGORIES.map((c) => c.value));

function isCatalogSort(value: string): value is CatalogSort {
  return CATALOG_SORTS.some((sort) => sort === value);
}

function isReviewSort(value: string): value is ReviewSort {
  return REVIEW_SORTS.some((sort) => sort === value);
}

function notFound(message: string): ApiError {
  return new ApiError(404, "NOT_FOUND", message);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseNumberParam(
  query: URLSearchParams,
  name: string,
  opts: { min?: number; integer?: boolean } = {},
): number | undefined {
  const raw = query.get(name);
  if (raw === null) return undefined;
  if (raw.trim() === "") {
    throw validationError(`${name} must be a number.`);
  }
  const value = Number(raw);
  const ok = Number.isFinite(value) && (opts.min === undefined || value >= opts.min);
  const intOk = !opts.integer || Number.isInteger(value);
  if (!ok || !intOk) {
    throw validationError(
      opts.integer
        ? `${name} must be an integer${opts.min !== undefined ? ` ≥ ${opts.min}` : ""}.`
        : `${name} must be a number${opts.min !== undefined ? ` ≥ ${opts.min}` : ""}.`,
    );
  }
  return value;
}

/* ------------------------------------------------------------------ *
 * Catalog engine — `GET /api/products` (contract §6.8).
 * ------------------------------------------------------------------ */

type CatalogQuery = {
  page: number;
  limit: number;
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  software?: string;
  sort: CatalogSort;
};

function parseCatalogQuery(query: URLSearchParams): CatalogQuery {
  const { page, limit } = parsePaging(query, DEFAULT_PAGE_SIZES.catalog);

  let q: string | undefined;
  const qRaw = query.get("q");
  if (qRaw !== null) {
    q = qRaw.trim();
    if (q.length < 2 || q.length > 100) {
      throw validationError("q must be between 2 and 100 characters.");
    }
  }

  const category = query.get("category");
  if (category !== null && !CATEGORY_VALUES.has(category)) {
    throw validationError("Unknown category.");
  }

  const sortRaw = query.get("sort") ?? "newest";
  if (!isCatalogSort(sortRaw)) {
    throw validationError("Unknown sort option.");
  }

  const minRating = parseNumberParam(query, "minRating", {
    min: 1,
    integer: true,
  });
  if (minRating !== undefined && minRating > 5) {
    throw validationError("minRating must be between 1 and 5.");
  }

  return {
    page,
    limit,
    q,
    category: category ?? undefined,
    minPrice: parseNumberParam(query, "minPrice", { min: 0 }),
    maxPrice: parseNumberParam(query, "maxPrice", { min: 0 }),
    minRating,
    software: query.get("software") ?? undefined,
    sort: sortRaw,
  };
}

function applyCatalogFilters(input: Product[], params: CatalogQuery): Product[] {
  let products = input.filter((product) => product.status === "approved");

  if (params.q) {
    const matcher = new RegExp(escapeRegExp(params.q), "i");
    products = products.filter((product) =>
      matcher.test(
        [
          product.name,
          product.shortDescription,
          product.sellerName,
          product.software ?? "",
          ...product.tags,
        ].join(" "),
      ),
    );
  }
  if (params.category) {
    products = products.filter((product) => product.category === params.category);
  }
  if (params.minPrice !== undefined) {
    products = products.filter((p) => p.effectivePrice >= params.minPrice!);
  }
  if (params.maxPrice !== undefined) {
    products = products.filter((p) => p.effectivePrice <= params.maxPrice!);
  }
  if (params.minRating !== undefined) {
    products = products.filter((p) => p.rating.avg >= params.minRating!);
  }
  if (params.software) {
    products = products.filter((product) => product.software === params.software);
  }

  const byNewest = (a: Product, b: Product) =>
    b.createdAt.localeCompare(a.createdAt);
  const sorted = [...products];
  switch (params.sort) {
    case "price_asc":
      sorted.sort(
        (a, b) => a.effectivePrice - b.effectivePrice || byNewest(a, b),
      );
      break;
    case "price_desc":
      sorted.sort(
        (a, b) => b.effectivePrice - a.effectivePrice || byNewest(a, b),
      );
      break;
    case "best_selling":
      sorted.sort((a, b) => b.totalSales - a.totalSales || byNewest(a, b));
      break;
    case "rating":
      sorted.sort(
        (a, b) => b.rating.avg - a.rating.avg || b.rating.count - a.rating.count,
      );
      break;
    default:
      sorted.sort(byNewest);
  }
  return sorted;
}

function listHandler(ctx: MockCtx): MockResult {
  const params = parseCatalogQuery(ctx.query);
  const filtered = applyCatalogFilters(getDb().products, params);
  const { rows, total, totalPages } = paginate(filtered, params.page, params.limit);
  return {
    data: {
      products: rows,
      pagination: {
        total,
        page: params.page,
        limit: params.limit,
        totalPages,
      },
    },
  };
}

/* ------------------------------------------------------------------ *
 * Reviews
 * ------------------------------------------------------------------ */

function productReviewsHandler(ctx: MockCtx): MockResult {
  const { id } = ctx.params;
  const product = getDb().products.find(
    (p) => p._id === id && p.status === "approved",
  );
  if (!product) throw notFound("Product not found.");

  const { page, limit } = parsePaging(ctx.query, DEFAULT_PAGE_SIZES.productReviews);
  const sortRaw = ctx.query.get("sort") ?? "newest";
  if (!isReviewSort(sortRaw)) {
    throw validationError("Unknown sort option.");
  }
  const sort = sortRaw;

  const reviews = getDb().reviews.filter(
    (r) => r.productId === id && r.status === "active",
  );
  reviews.sort((a, b) => {
    if (sort === "oldest") return a.createdAt.localeCompare(b.createdAt);
    if (sort === "rating_desc") return b.rating - a.rating || b.createdAt.localeCompare(a.createdAt);
    return b.createdAt.localeCompare(a.createdAt);
  });

  const { rows, total, totalPages } = paginate(reviews, page, limit);
  return {
    data: {
      reviews: rows.map(toPublicReview),
      pagination: { total, page, limit, totalPages },
    },
  };
}

function featuredReviewsHandler(ctx: MockCtx): MockResult {
  const limitRaw = ctx.query.get("limit");
  const limit = limitRaw === null ? 8 : Number(limitRaw);
  if (!Number.isInteger(limit) || limit < 4 || limit > 50) {
    throw validationError("limit must be an integer between 4 and 50.");
  }
  const reviews = getDb()
    .reviews.filter((r) => r.status === "active")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
  return { data: { reviews: reviews.map(toPublicReview) } };
}

/* ------------------------------------------------------------------ *
 * Sellers (contract §6.9)
 * ------------------------------------------------------------------ */

function featuredSellersHandler(ctx: MockCtx): MockResult {
  const { limit } = parsePaging(ctx.query, 6, 12);
  const sellers = getDb()
    .users.filter((u) => u.role === "seller" && u.storeName)
    .slice(0, limit)
    .map((seller) => ({
      _id: seller._id,
      name: seller.name,
      storeName: seller.storeName,
      image: seller.image,
      productCount: approvedProductsOf(seller._id).length,
    }));
  return { data: { sellers } };
}

function sellerDetailHandler(ctx: MockCtx): MockResult {
  const { id } = ctx.params;
  if (!OBJECT_ID.test(id)) throw notFound("Seller not found.");

  const store = getDb();
  const seller = store.users.find((u) => u._id === id);
  const publicSeller = toSellerPublic(seller, store.products); // 404s when not a seller

  const { page, limit } = parsePaging(ctx.query, DEFAULT_PAGE_SIZES.catalog);
  const own = approvedProductsOf(id).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  const { rows, total, totalPages } = paginate(own, page, limit);

  return {
    data: {
      seller: publicSeller,
      products: rows,
      pagination: { total, page, limit, totalPages },
    },
  };
}

/* ------------------------------------------------------------------ *
 * Users (contract §6.3)
 * ------------------------------------------------------------------ */

function meHandler(ctx: MockCtx): MockResult {
  return { data: { user: requireUser(ctx.headers) } };
}

/** §6.6 — own application status: full record or `{ status: "none" }`. */
function applicationStatusHandler(ctx: MockCtx): MockResult {
  const user = requireUser(ctx.headers);
  const application = getDb().applications.find((a) => a.userId === user._id);
  return { data: { application: application ?? { status: "none" } } };
}

type ProfilePatch = {
  name?: unknown;
  phone?: unknown;
  bio?: unknown;
  image?: unknown;
};

function assertString(value: unknown, field: string, max: number, opts: { min?: number } = {}): string {
  const min = opts.min ?? 0;
  if (typeof value !== "string" || value.length < min || value.length > max) {
    throw validationError(`${field} must be a string of ${min}–${max} characters.`);
  }
  return value;
}

function patchMeHandler(ctx: MockCtx): MockResult {
  const user = requireUser(ctx.headers);
  const body: ProfilePatch =
    typeof ctx.body === "object" && ctx.body !== null
      ? (ctx.body as ProfilePatch)
      : {};

  // Allowlisted fields only — `role`/`status`/`email`/`storeName` are
  // silently dropped, exactly like the real endpoint (§6.3).
  if (body.name !== undefined) user.name = assertString(body.name, "name", 120, { min: 1 });
  if (body.phone !== undefined) user.phone = assertString(body.phone, "phone", 30);
  if (body.bio !== undefined) user.bio = assertString(body.bio, "bio", 500);
  if (body.image !== undefined) {
    const image = assertString(body.image, "image", 500);
    if (image && !/^https?:\/\/\S+$/.test(image)) {
      throw validationError("image must be an https URL.");
    }
    user.image = image || null;
  }
  user.updatedAt = new Date().toISOString();

  return { data: { user }, message: "Profile updated." };
}

/* ------------------------------------------------------------------ *
 * Product detail / sections
 * ------------------------------------------------------------------ */

function productDetailHandler(ctx: MockCtx): MockResult {
  const { id } = ctx.params;
  const product = getDb().products.find(
    (p) => p._id === id && p.status === "approved",
  );
  if (!product) throw notFound("Product not found.");
  return { data: { product } };
}

function sectionHandler(
  sort: "newest" | "totalSales",
  fixedLimit?: number,
): (ctx: MockCtx) => MockResult {
  return (ctx) => {
    const limit =
      fixedLimit ??
      parsePaging(ctx.query, 8, 20).limit;
    const products = getDb()
      .products.filter((p) => p.status === "approved")
      .sort((a, b) =>
        sort === "totalSales"
          ? b.totalSales - a.totalSales || b.createdAt.localeCompare(a.createdAt)
          : b.createdAt.localeCompare(a.createdAt),
      )
      .slice(0, limit);
    return { data: { products } };
  };
}

function byIdsHandler(ctx: MockCtx): MockResult {
  const raw = ctx.query.get("ids") ?? "";
  const ids = raw.split(",").map((id) => id.trim()).filter(Boolean);
  if (ids.length < 1 || ids.length > 3) {
    throw validationError("ids must contain between 1 and 3 comma-separated ids.");
  }
  if (ids.some((id) => !OBJECT_ID.test(id))) {
    throw validationError("ids must be 24-character hex strings.");
  }
  const store = getDb();
  const products = ids
    .map((id) => store.products.find((p) => p._id === id && p.status === "approved"))
    .filter((p): p is Product => p !== undefined);
  return { data: { products } };
}

type CheckoutItem = { productId?: unknown; quantity?: unknown };
type CheckoutBody = { items?: unknown; couponCode?: unknown };

const mockCheckoutSessions = new Map<string, number>();
let mockOrderSequence = 0;

function checkoutHandler(ctx: MockCtx): MockResult {
  const user = requireUser(ctx.headers);
  if (user.role !== "buyer") {
    throw new ApiError(403, "FORBIDDEN", "Only buyer accounts can checkout.");
  }

  const body: CheckoutBody =
    typeof ctx.body === "object" && ctx.body !== null
      ? (ctx.body as CheckoutBody)
      : {};
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 20) {
    throw validationError("Cart must contain between 1 and 20 items.");
  }

  const items: Array<{
    productId: string;
    quantity: number;
    unitPrice: number;
    unitPricePaid: number;
    commissionAmount: number;
    netAmount: number;
  }> = [];

  for (const rawItem of body.items as CheckoutItem[]) {
    if (
      typeof rawItem !== "object" ||
      rawItem === null ||
      typeof rawItem.productId !== "string" ||
      !OBJECT_ID.test(rawItem.productId)
    ) {
      throw validationError("Each checkout item requires a valid productId.");
    }

    const quantity =
      rawItem.quantity === undefined ? 1 : rawItem.quantity;
    if (
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 5
    ) {
      throw validationError("Quantity must be an integer between 1 and 5.");
    }

    const product = getDb().products.find(
      (candidate) =>
        candidate._id === rawItem.productId &&
        candidate.status === "approved",
    );
    if (!product) {
      throw validationError("The cart contains an unknown or unavailable product.");
    }

    items.push({
      productId: product._id,
      quantity,
      unitPrice: product.regularPrice,
      unitPricePaid: product.effectivePrice,
      commissionAmount: Math.round(product.effectivePrice * quantity * 0.1 * 100) / 100,
      netAmount: Math.round(product.effectivePrice * quantity * 0.9 * 100) / 100,
    });
  }

  const subtotal = Math.round(
    items.reduce((total, item) => total + item.unitPricePaid * item.quantity, 0) * 100,
  ) / 100;
  const discountTotal = Math.round(
    items.reduce(
      (total, item) => total + (item.unitPrice - item.unitPricePaid) * item.quantity,
      0,
    ) * 100,
  ) / 100;
  const total = subtotal;
  mockOrderSequence += 1;
  const orderNo = `PM-MOCK${String(mockOrderSequence).padStart(4, "0")}`;
  const sessionId = `cs_mock_${Date.now()}_${mockOrderSequence}`;
  mockCheckoutSessions.set(sessionId, Date.now());

  return {
    data: {
      order: {
        _id: `675f40cc2b3c4d5e6f7a8e${String(mockOrderSequence).padStart(2, "0")}`,
        orderNo,
        status: "pending",
        subtotal,
        discountTotal,
        total,
        currency: "usd",
        createdAt: new Date().toISOString(),
      },
      checkout: {
        url: `/checkout/success?session_id=${encodeURIComponent(sessionId)}`,
      },
    },
  };
}

function paymentStatusHandler(ctx: MockCtx): MockResult {
  const sessionId = ctx.query.get("sessionId") ?? ctx.query.get("session_id");
  if (!sessionId) {
    throw validationError("sessionId is required.");
  }

  const createdAt = mockCheckoutSessions.get(sessionId);
  if (createdAt === undefined) {
    return { data: { recorded: false } };
  }
  return { data: { recorded: Date.now() - createdAt >= 2500 } };
}

/* ------------------------------------------------------------------ *
 * Table — literals before `:params`.
 * ------------------------------------------------------------------ */

export const mockRoutes: MockRoute[] = [
  { method: "GET", pattern: "/api/categories", handler: () => ({ data: { categories: CATEGORIES } }) },
  { method: "GET", pattern: "/api/products", handler: listHandler },
  { method: "GET", pattern: "/api/products/featured", handler: sectionHandler("newest", 6) },
  { method: "GET", pattern: "/api/products/trending", handler: sectionHandler("totalSales") },
  { method: "GET", pattern: "/api/products/recent", handler: sectionHandler("newest") },
  { method: "GET", pattern: "/api/products/by-ids", handler: byIdsHandler },
  { method: "GET", pattern: "/api/products/:id/reviews", handler: productReviewsHandler },
  { method: "GET", pattern: "/api/products/:id", handler: productDetailHandler },
  { method: "GET", pattern: "/api/sellers/featured", handler: featuredSellersHandler },
  { method: "GET", pattern: "/api/sellers/:id", handler: sellerDetailHandler },
  { method: "GET", pattern: "/api/reviews/featured", handler: featuredReviewsHandler },
  { method: "POST", pattern: "/api/orders/checkout", handler: checkoutHandler },
  { method: "GET", pattern: "/api/payments/status", handler: paymentStatusHandler },
  { method: "GET", pattern: "/api/users/me", handler: meHandler },
  { method: "PATCH", pattern: "/api/users/me", handler: patchMeHandler },
  { method: "GET", pattern: "/api/seller-applications/me", handler: applicationStatusHandler },
];
