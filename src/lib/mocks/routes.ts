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
  AdminStats,
  CatalogSort,
  Order,
  PaymentSummary,
  Product,
  Review,
  ReviewSort,
  SellerEarnings,
  SellerSale,
  SellerStats,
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

/**
 * AI recommendations mock (contract §6.16): keyword-score the approved
 * catalog instead of calling a provider — same response shape, so the UI
 * can't tell mock from Express. Always "succeeds"; the 502 fallback path
 * is exercised against the real API.
 */
function aiRecommendationsHandler(ctx: MockCtx): MockResult {
  const body =
    typeof ctx.body === "object" && ctx.body !== null
      ? (ctx.body as { query?: unknown; limit?: unknown })
      : {};
  const query = typeof body.query === "string" ? body.query.trim() : "";
  if (query.length < 2 || query.length > 300) {
    throw validationError("query must be between 2 and 300 characters.");
  }
  const limit =
    body.limit === undefined
      ? 6
      : typeof body.limit === "number" &&
          Number.isInteger(body.limit) &&
          body.limit >= 1 &&
          body.limit <= 12
        ? body.limit
        : (() => {
            throw validationError("limit must be an integer between 1 and 12.");
          })();

  const terms = query.toLowerCase().split(/\s+/).filter((term) => term.length > 1);
  const score = (product: Product) => {
    const haystack =
      `${product.name} ${product.category} ${product.tags.join(" ")} ${product.shortDescription}`.toLowerCase();
    return terms.reduce(
      (total, term) => total + (haystack.includes(term) ? 1 : 0),
      0,
    );
  };

  const ranked = getDb()
    .products.filter((p) => p.status === "approved")
    .map((product) => ({ product, score: score(product) }))
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) => b.score - a.score || b.product.totalSales - a.product.totalSales,
    )
    .slice(0, limit)
    .map((entry) => entry.product);

  return {
    data: {
      source: "ai",
      products: ranked,
      ...(ranked.length > 0
        ? { explanation: `Top keyword matches for “${query}”.` }
        : {}),
    },
  };
}

type CheckoutItem = { productId?: unknown; quantity?: unknown };type CheckoutBody = { items?: unknown; couponCode?: unknown };

const mockCheckoutSessions = new Map<string, { createdAt: number; orderId: string }>();
const mockOrders: Order[] = [];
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
  const now = new Date().toISOString();
  const orderId = `675f40cc2b3c4d5e6f7a8e${String(mockOrderSequence).padStart(2, "0")}`;
  mockCheckoutSessions.set(sessionId, { createdAt: Date.now(), orderId });
  mockOrders.push({
    _id: orderId,
    orderNo,
    buyerId: user._id,
    buyerName: user.name,
    buyerEmail: user.email,
    items: items.map((item) => {
      const product = getDb().products.find((candidate) => candidate._id === item.productId);
      return {
        productId: item.productId,
        title: product?.name ?? "Product",
        thumbnail: product?.thumbnail ?? "",
        category: product?.category ?? "other",
        sellerId: product?.sellerId ?? "",
        sellerName: product?.sellerName ?? "Seller",
        unitPrice: item.unitPrice,
        unitPricePaid: item.unitPricePaid,
        quantity: item.quantity,
        commissionAmount: item.commissionAmount,
        netAmount: item.netAmount,
      };
    }),
    subtotal,
    discountTotal,
    total,
    currency: "usd",
    status: "pending",
    payment: {
      gateway: "stripe",
      status: "pending",
      amount: total,
      currency: "usd",
      transactionId: "",
      validatedAt: null,
      failureReason: "",
    },
    createdAt: now,
    updatedAt: now,
  });

  return {
    data: {
      order: {
        _id: orderId,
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

  const session = mockCheckoutSessions.get(sessionId);
  if (session === undefined) {
    return { data: { recorded: false } };
  }
  const recorded = Date.now() - session.createdAt >= 2500;
  if (recorded) {
    const order = mockOrders.find((item) => item._id === session.orderId);
    if (order && order.status !== "paid") {
      order.status = "paid";
      order.payment.status = "paid";
      order.payment.transactionId = `txn_mock_${session.orderId.slice(-6)}`;
      order.payment.validatedAt = new Date().toISOString();
      order.updatedAt = new Date().toISOString();
    }
  }
  return { data: { recorded } };
}

/* ------------------------------------------------------------------ *
 * Buyer dashboard and purchases
 * ------------------------------------------------------------------ */

function buyerStatsHandler(ctx: MockCtx): MockResult {
  const user = requireUser(ctx.headers);
  if (user.role !== "buyer") {
    throw new ApiError(403, "FORBIDDEN", "Only buyer accounts can view purchase stats.");
  }
  const own = mockOrders.filter((order) => order.buyerId === user._id);
  const paid = own.filter((order) => order.payment.status === "paid");
  const purchasedProducts = new Set(
    paid.flatMap((order) => order.items.map((item) => item.productId)),
  ).size;
  const reviewsCount = getDb().reviews.filter(
    (review) =>
      review.status === "active" &&
      ((review.buyerId !== undefined && review.buyerId === user._id) ||
        review.buyerName === user.name),
  ).length;
  const recentPurchases = own
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5)
    .map((order) => ({
      orderNo: order.orderNo,
      createdAt: order.createdAt,
      total: order.total,
      paymentStatus: order.payment.status,
      orderStatus: order.status,
      itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    }));

  return {
    data: {
      overview: {
        totalPurchases: paid.length,
        totalSpent: paid.reduce((sum, order) => sum + order.total, 0),
        purchasedProducts,
        totalReviews: reviewsCount,
      },
      recentPurchases,
    },
  };
}

function ownOrdersHandler(ctx: MockCtx): MockResult {
  const user = requireUser(ctx.headers);
  if (user.role !== "buyer") {
    throw new ApiError(403, "FORBIDDEN", "Only buyer accounts can view purchases.");
  }
  const status = ctx.query.get("status");
  if (
    status !== null &&
    !["pending", "paid", "failed", "cancelled"].includes(status)
  ) {
    throw validationError("Unknown order status.");
  }

  const { page, limit } = parsePaging(ctx.query, DEFAULT_PAGE_SIZES.buyerLists);
  let own = mockOrders.filter((order) => order.buyerId === user._id);
  if (status) own = own.filter((order) => order.status === status);
  own = own.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const { rows, total, totalPages } = paginate(own, page, limit);
  return {
    data: {
      orders: rows,
      pagination: { total, page, limit, totalPages },
    },
  };
}

function ownOrderDetailHandler(ctx: MockCtx): MockResult {
  const user = requireUser(ctx.headers);
  if (user.role !== "buyer") {
    throw new ApiError(403, "FORBIDDEN", "Only buyer accounts can view purchases.");
  }
  const id = ctx.params.id;
  const order = mockOrders.find(
    (item) =>
      item.buyerId === user._id &&
      (item._id === id || item.orderNo === id),
  );
  if (!order) throw notFound("Order not found.");
  return { data: { order } };
}

/* ------------------------------------------------------------------ *
 * Seller dashboard
 * ------------------------------------------------------------------ */

function requireSeller(ctx: MockCtx) {
  const user = requireUser(ctx.headers);
  if (user.role !== "seller") {
    throw new ApiError(403, "FORBIDDEN", "Only seller accounts can access this resource.");
  }
  return user;
}

function sellerProductsHandler(ctx: MockCtx): MockResult {
  const seller = requireSeller(ctx);
  const status = ctx.query.get("status");
  if (status && !["pending", "approved", "rejected", "archived"].includes(status)) {
    throw validationError("Unknown product status.");
  }
  const q = ctx.query.get("q")?.trim().toLowerCase();
  let products = getDb().products.filter((product) => product.sellerId === seller._id);
  if (status) products = products.filter((product) => product.status === status);
  if (q) {
    products = products.filter((product) =>
      [product.name, product.category, product.shortDescription]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }

  const sort = ctx.query.get("sort") ?? "newest";
  products = [...products].sort((a, b) => {
    if (sort === "price_asc") return a.effectivePrice - b.effectivePrice;
    if (sort === "price_desc") return b.effectivePrice - a.effectivePrice;
    if (sort === "best_selling") return b.totalSales - a.totalSales;
    if (sort === "rating") return b.rating.avg - a.rating.avg;
    return b.createdAt.localeCompare(a.createdAt);
  });
  const { page, limit } = parsePaging(ctx.query, DEFAULT_PAGE_SIZES.dashboardTables);
  const { rows, total, totalPages } = paginate(products, page, limit);
  return {
    data: {
      products: rows,
      pagination: { total, page, limit, totalPages },
    },
  };
}

type SellerProductWrite = {
  name?: unknown;
  category?: unknown;
  software?: unknown;
  shortDescription?: unknown;
  fullDescription?: unknown;
  thumbnail?: unknown;
  previewImages?: unknown;
  regularPrice?: unknown;
  discountPrice?: unknown;
  tags?: unknown;
};

function assertSellerProductBody(body: SellerProductWrite, creating: boolean): SellerProductWrite {
  if (
    creating &&
    (typeof body.name !== "string" ||
      body.name.trim().length < 3 ||
      body.name.trim().length > 120 ||
      typeof body.category !== "string" ||
      !CATEGORIES.some((category) => category.value === body.category) ||
      typeof body.shortDescription !== "string" ||
      body.shortDescription.trim().length < 10 ||
      typeof body.fullDescription !== "string" ||
      body.fullDescription.trim().length < 20 ||
      typeof body.thumbnail !== "string" ||
      !/^https:\/\//i.test(body.thumbnail) ||
      typeof body.regularPrice !== "number")
  ) {
    throw validationError("Product fields are incomplete or invalid.");
  }
  if (
    body.regularPrice !== undefined &&
    (typeof body.regularPrice !== "number" ||
      body.regularPrice < 0 ||
      body.regularPrice > 9999)
  ) {
    throw validationError("regularPrice must be between 0 and 9999.");
  }
  if (
    body.discountPrice !== undefined &&
    (typeof body.discountPrice !== "number" ||
      body.discountPrice < 0)
  ) {
    throw validationError("discountPrice must be 0 or greater.");
  }
  if (
    body.thumbnail !== undefined &&
    (typeof body.thumbnail !== "string" ||
      !/^https:\/\//i.test(body.thumbnail))
  ) {
    throw validationError("thumbnail must be a valid HTTPS URL.");
  }
  return body;
}

function createSellerProductHandler(ctx: MockCtx): MockResult {
  const seller = requireSeller(ctx);
  const body: SellerProductWrite =
    typeof ctx.body === "object" && ctx.body !== null
      ? (ctx.body as SellerProductWrite)
      : {};
  const valid = assertSellerProductBody(body, true);
  const regularPrice = valid.regularPrice as number;
  const discountPrice =
    typeof valid.discountPrice === "number" ? valid.discountPrice : null;
  if (discountPrice !== null && discountPrice >= regularPrice) {
    throw validationError("discountPrice must be lower than regularPrice.");
  }
  const now = new Date().toISOString();
  const product: Product = {
    _id: `675f60${String(getDb().products.length + 1).padStart(18, "0")}`,
    sellerId: seller._id,
    sellerName: seller.storeName ?? seller.name,
    name: (valid.name as string).trim(),
    category: valid.category as Product["category"],
    software: typeof valid.software === "string" ? valid.software : null,
    shortDescription: (valid.shortDescription as string).trim(),
    fullDescription: (valid.fullDescription as string).trim(),
    thumbnail: valid.thumbnail as string,
    previewImages:
      Array.isArray(valid.previewImages) &&
      valid.previewImages.every((item) => typeof item === "string")
        ? (valid.previewImages as string[])
        : [],
    regularPrice,
    discountPrice,
    effectivePrice: discountPrice ?? regularPrice,
    tags: Array.isArray(valid.tags)
      ? valid.tags.filter((tag): tag is string => typeof tag === "string").slice(0, 10)
      : [],
    status: "pending",
    rejectionReason: null,
    rating: { avg: 0, count: 0 },
    totalSales: 0,
    createdAt: now,
    updatedAt: now,
  };
  getDb().products.push(product);
  return { data: { product }, status: 201, message: "Product submitted for review." };
}

function sellerProductDetailHandler(ctx: MockCtx): MockResult {
  const seller = requireSeller(ctx);
  const product = getDb().products.find(
    (item) => item._id === ctx.params.id && item.sellerId === seller._id,
  );
  if (!product) throw notFound("Product not found.");
  return { data: { product } };
}

function updateSellerProductHandler(ctx: MockCtx): MockResult {
  const seller = requireSeller(ctx);
  const product = getDb().products.find(
    (item) => item._id === ctx.params.id && item.sellerId === seller._id,
  );
  if (!product) throw notFound("Product not found.");
  const body: SellerProductWrite =
    typeof ctx.body === "object" && ctx.body !== null
      ? (ctx.body as SellerProductWrite)
      : {};
  assertSellerProductBody(body, false);

  if (typeof body.name === "string") product.name = body.name.trim();
  if (typeof body.category === "string") product.category = body.category as Product["category"];
  if (typeof body.software === "string") product.software = body.software;
  if (typeof body.shortDescription === "string") product.shortDescription = body.shortDescription.trim();
  if (typeof body.fullDescription === "string") product.fullDescription = body.fullDescription.trim();
  if (typeof body.thumbnail === "string") product.thumbnail = body.thumbnail;
  if (Array.isArray(body.previewImages)) product.previewImages = body.previewImages as string[];
  if (typeof body.regularPrice === "number") product.regularPrice = body.regularPrice;
  if (typeof body.discountPrice === "number") product.discountPrice = body.discountPrice;
  if (body.discountPrice === null) product.discountPrice = null;
  if (typeof body.tags === "string") {
    product.tags = body.tags.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 10);
  } else if (Array.isArray(body.tags)) {
    product.tags = body.tags.filter((tag): tag is string => typeof tag === "string").slice(0, 10);
  }
  product.effectivePrice =
    product.discountPrice !== null && product.discountPrice < product.regularPrice
      ? product.discountPrice
      : product.regularPrice;
  product.status = "pending";
  product.rejectionReason = null;
  product.updatedAt = new Date().toISOString();
  return { data: { product } };
}

function deleteSellerProductHandler(ctx: MockCtx): MockResult {
  const seller = requireSeller(ctx);
  const products = getDb().products;
  const index = products.findIndex(
    (item) => item._id === ctx.params.id && item.sellerId === seller._id,
  );
  if (index < 0) throw notFound("Product not found.");
  const product = products[index];
  if (product.totalSales > 0) {
    product.status = "archived";
    product.updatedAt = new Date().toISOString();
    return { data: { product } };
  }
  products.splice(index, 1);
  return { data: { deleted: true } };
}

function sellerSalesHandler(ctx: MockCtx): MockResult {
  const seller = requireSeller(ctx);
  const ownProductIds = new Set(
    getDb().products
      .filter((product) => product.sellerId === seller._id)
      .map((product) => product._id),
  );
  const sales: SellerSale[] = mockOrders
    .filter((order) => order.status === "paid")
    .flatMap((order) =>
      order.items
        .filter((item) => ownProductIds.has(item.productId))
        .map((item) => {
          const gross = item.unitPricePaid * item.quantity;
          const commission = Math.round(gross * 0.1 * 100) / 100;
          return {
            orderNo: order.orderNo,
            productId: item.productId,
            title: item.title,
            thumbnail: item.thumbnail,
            purchasedAt: order.createdAt,
            quantity: item.quantity,
            gross,
            commission,
            net: Math.round((gross - commission) * 100) / 100,
          };
        }),
    );

  // Seed representative sales when no live checkout has occurred, so the
  // seller dashboard remains demonstrable against the contract mock.
  if (sales.length === 0) {
    const own = getDb().products.filter(
      (product) =>
        product.sellerId === seller._id &&
        product.status === "approved",
    );
    own.slice(0, 4).forEach((product, index) => {
      const quantity = (index % 2) + 1;
      const gross = product.effectivePrice * quantity;
      const commission = Math.round(gross * 0.1 * 100) / 100;
      sales.push({
        orderNo: `PM-MOCK${String(index + 1).padStart(4, "0")}`,
        productId: product._id,
        title: product.name,
        thumbnail: product.thumbnail,
        purchasedAt: new Date(Date.UTC(2026, 10, 20 - index * 3)).toISOString(),
        quantity,
        gross,
        commission,
        net: Math.round((gross - commission) * 100) / 100,
      });
    });
  }

  const from = ctx.query.get("from");
  const to = ctx.query.get("to");
  const filtered = sales.filter((sale) => {
    if (from && sale.purchasedAt < from) return false;
    if (to && sale.purchasedAt > to) return false;
    return true;
  });
  filtered.sort((a, b) => b.purchasedAt.localeCompare(a.purchasedAt));
  const { page, limit } = parsePaging(ctx.query, DEFAULT_PAGE_SIZES.dashboardTables);
  const { rows, total, totalPages } = paginate(filtered, page, limit);
  return {
    data: {
      sales: rows,
      pagination: { total, page, limit, totalPages },
    },
  };
}

function sellerEarningsHandler(ctx: MockCtx): MockResult {
  const seller = requireSeller(ctx);
  const allSales = getSellerAllSales(seller._id);
  const grossSales = Math.round(
    allSales.reduce((sum, sale) => sum + sale.gross, 0) * 100,
  ) / 100;
  const commission = Math.round(
    allSales.reduce((sum, sale) => sum + sale.commission, 0) * 100,
  ) / 100;
  const earnings: SellerEarnings = {
    summary: {
      grossSales,
      commission,
      netEarnings: Math.round((grossSales - commission) * 100) / 100,
      currency: "usd",
      paidItems: allSales.reduce((sum, sale) => sum + sale.quantity, 0),
    },
    history: allSales.map((sale) => ({
      orderNo: sale.orderNo,
      date: sale.purchasedAt,
      productId: sale.productId,
      title: sale.title,
      gross: sale.gross,
      commission: sale.commission,
      net: sale.net,
    })),
  };
  const { page, limit } = parsePaging(ctx.query, DEFAULT_PAGE_SIZES.dashboardTables);
  const paged = paginate(earnings.history, page, limit);
  return {
    data: {
      ...earnings,
      history: paged.rows,
      pagination: { total: paged.total, page, limit, totalPages: paged.totalPages },
    },
  };
}

function getSellerAllSales(sellerId: string): SellerSale[] {
  const ownProductIds = new Set(
    getDb().products
      .filter((product) => product.sellerId === sellerId)
      .map((product) => product._id),
  );
  const sales: SellerSale[] = mockOrders
    .filter((order) => order.status === "paid")
    .flatMap((order) =>
      order.items
        .filter((item) => ownProductIds.has(item.productId))
        .map((item) => {
          const gross = item.unitPricePaid * item.quantity;
          const commission = Math.round(gross * 0.1 * 100) / 100;
          return {
            orderNo: order.orderNo,
            productId: item.productId,
            title: item.title,
            thumbnail: item.thumbnail,
            purchasedAt: order.createdAt,
            quantity: item.quantity,
            gross,
            commission,
            net: Math.round((gross - commission) * 100) / 100,
          };
        }),
    );
  if (sales.length > 0) return sales;
  return getDb()
    .products.filter(
      (product) => product.sellerId === sellerId && product.status === "approved",
    )
    .slice(0, 4)
    .map((product, index) => {
      const quantity = (index % 2) + 1;
      const gross = product.effectivePrice * quantity;
      const commission = Math.round(gross * 0.1 * 100) / 100;
      return {
        orderNo: `PM-MOCK${String(index + 1).padStart(4, "0")}`,
        productId: product._id,
        title: product.name,
        thumbnail: product.thumbnail,
        purchasedAt: new Date(Date.UTC(2026, 10, 20 - index * 3)).toISOString(),
        quantity,
        gross,
        commission,
        net: Math.round((gross - commission) * 100) / 100,
      };
    });
}

function sellerStatsHandler(ctx: MockCtx): MockResult {
  const seller = requireSeller(ctx);
  const own = getDb().products.filter((product) => product.sellerId === seller._id);
  const approved = own.filter((product) => product.status === "approved");
  const sales = getSellerAllSales(seller._id);
  const grossEarnings = sales.reduce((sum, sale) => sum + sale.gross, 0);
  const commission = sales.reduce((sum, sale) => sum + sale.commission, 0);
  const months = [
    { month: "2026-08", units: 3, gross: 48, net: 43.2 },
    { month: "2026-09", units: 5, gross: 76, net: 68.4 },
    { month: "2026-10", units: 7, gross: 112, net: 100.8 },
    { month: "2026-11", units: sales.length, gross: grossEarnings, net: grossEarnings - commission },
  ];
  const rated = approved.filter((product) => product.rating.count > 0);
  const averageRating = rated.length
    ? rated.reduce((sum, product) => sum + product.rating.avg, 0) / rated.length
    : null;
  const stats: SellerStats = {
    overview: {
      totalProducts: own.length,
      approved: approved.length,
      pending: own.filter((product) => product.status === "pending").length,
      rejected: own.filter((product) => product.status === "rejected").length,
      totalSales: sales.reduce((sum, sale) => sum + sale.quantity, 0),
      grossEarnings,
      commission,
      netEarnings: grossEarnings - commission,
      averageRating:
        averageRating === null
          ? null
          : Math.round(averageRating * 10) / 10,
    },
    monthlySales: months,
    bestSellers: [...approved]
      .sort((a, b) => b.totalSales - a.totalSales)
      .slice(0, 5)
      .map((product) => ({
        productId: product._id,
        title: product.name,
        thumbnail: product.thumbnail,
        totalSales: product.totalSales,
      })),
  };
  return { data: stats };
}

/* ------------------------------------------------------------------ *
 * Admin dashboard and moderation
 * ------------------------------------------------------------------ */

function requireAdmin(ctx: MockCtx) {
  const user = requireUser(ctx.headers);
  if (user.role !== "admin") {
    throw new ApiError(403, "FORBIDDEN", "Only admin accounts can access this resource.");
  }
  return user;
}

function adminStatsHandler(ctx: MockCtx): MockResult {
  requireAdmin(ctx);
  const users = getDb().users;
  const products = getDb().products;
  const stats: AdminStats = {
    totals: {
      users: users.length,
      sellers: users.filter((user) => user.role === "seller").length,
      buyers: users.filter((user) => user.role === "buyer").length,
      admins: users.filter((user) => user.role === "admin").length,
      products: products.filter((product) => product.status === "approved").length,
      pendingApprovals: products.filter((product) => product.status === "pending").length,
      orders: mockOrders.length,
      verifiedRevenue: mockOrders
        .filter((order) => order.payment.status === "paid")
        .reduce((sum, order) => sum + order.total, 0),
    },
    monthlySales: [
      { month: "2026-09", orders: 4, revenue: 96 },
      { month: "2026-10", orders: 7, revenue: 188 },
      { month: "2026-11", orders: 11, revenue: 342 },
      { month: "2026-12", orders: mockOrders.filter((order) => order.status === "paid").length, revenue: mockOrders.filter((order) => order.status === "paid").reduce((sum, order) => sum + order.total, 0) },
    ],
    monthlyRegistrations: [
      { month: "2026-09", count: 3 },
      { month: "2026-10", count: 5 },
      { month: "2026-11", count: 8 },
      { month: "2026-12", count: users.length },
    ],
    categoryDistribution: CATEGORIES.map((category) => ({
      category: category.value,
      count: products.filter(
        (product) =>
          product.status === "approved" &&
          product.category === category.value,
      ).length,
    })),
  };
  return { data: stats };
}

function adminUsersHandler(ctx: MockCtx): MockResult {
  requireAdmin(ctx);
  const q = ctx.query.get("q")?.trim().toLowerCase();
  const role = ctx.query.get("role");
  const status = ctx.query.get("status");
  let users = [...getDb().users];
  if (q) users = users.filter((user) => `${user.name} ${user.email}`.toLowerCase().includes(q));
  if (role) users = users.filter((user) => user.role === role);
  if (status) users = users.filter((user) => user.status === status);
  const { page, limit } = parsePaging(ctx.query, DEFAULT_PAGE_SIZES.dashboardTables);
  const paged = paginate(users, page, limit);
  return {
    data: {
      users: paged.rows,
      pagination: { total: paged.total, page, limit, totalPages: paged.totalPages },
    },
  };
}

function changeAdminUserRoleHandler(ctx: MockCtx): MockResult {
  requireAdmin(ctx);
  const body = typeof ctx.body === "object" && ctx.body !== null ? ctx.body as { role?: unknown } : {};
  if (body.role !== "buyer" && body.role !== "seller" && body.role !== "admin") {
    throw validationError("role must be buyer, seller or admin.");
  }
  const user = getDb().users.find((item) => item._id === ctx.params.id);
  if (!user) throw notFound("User not found.");
  if (user.role === "admin" && body.role !== "admin") {
    const activeAdmins = getDb().users.filter((item) => item.role === "admin" && item.status === "active");
    if (activeAdmins.length <= 1) {
      throw new ApiError(409, "CONFLICT", "The last active admin cannot be demoted.");
    }
  }
  user.role = body.role;
  user.updatedAt = new Date().toISOString();
  return { data: { user } };
}

function changeAdminUserStatusHandler(ctx: MockCtx): MockResult {
  requireAdmin(ctx);
  const body = typeof ctx.body === "object" && ctx.body !== null ? ctx.body as { status?: unknown } : {};
  if (body.status !== "active" && body.status !== "blocked") {
    throw validationError("status must be active or blocked.");
  }
  const user = getDb().users.find((item) => item._id === ctx.params.id);
  if (!user) throw notFound("User not found.");
  if (user.role === "admin" && body.status === "blocked") {
    const activeAdmins = getDb().users.filter((item) => item.role === "admin" && item.status === "active");
    if (activeAdmins.length <= 1) {
      throw new ApiError(409, "CONFLICT", "The last active admin cannot be blocked.");
    }
  }
  user.status = body.status;
  user.updatedAt = new Date().toISOString();
  return { data: { user } };
}

function adminApplicationsHandler(ctx: MockCtx): MockResult {
  requireAdmin(ctx);
  const status = ctx.query.get("status");
  let applications = [...getDb().applications];
  if (status) applications = applications.filter((item) => item.status === status);
  const { page, limit } = parsePaging(ctx.query, DEFAULT_PAGE_SIZES.dashboardTables);
  const paged = paginate(applications, page, limit);
  return {
    data: {
      applications: paged.rows,
      pagination: { total: paged.total, page, limit, totalPages: paged.totalPages },
    },
  };
}

function approveAdminApplicationHandler(ctx: MockCtx): MockResult {
  requireAdmin(ctx);
  const application = getDb().applications.find((item) => item.userId === ctx.params.id);
  if (!application) throw notFound("Seller application not found.");
  if (application.status !== "pending") throw new ApiError(409, "CONFLICT", "This application has already been decided.");
  application.status = "approved";
  application.reviewedAt = new Date().toISOString();
  const user = getDb().users.find((item) => item._id === ctx.params.id);
  if (!user) throw notFound("User not found.");
  user.role = "seller";
  user.storeName = application.storeName;
  user.storeDescription = application.storeDescription;
  user.updatedAt = new Date().toISOString();
  return { data: { user } };
}

function rejectAdminApplicationHandler(ctx: MockCtx): MockResult {
  requireAdmin(ctx);
  const application = getDb().applications.find((item) => item.userId === ctx.params.id);
  if (!application) throw notFound("Seller application not found.");
  if (application.status !== "pending") throw new ApiError(409, "CONFLICT", "This application has already been decided.");
  const body = typeof ctx.body === "object" && ctx.body !== null ? ctx.body as { reason?: unknown } : {};
  if (typeof body.reason !== "string" || body.reason.trim().length < 5 || body.reason.trim().length > 500) {
    throw validationError("reason must contain 5–500 characters.");
  }
  application.status = "rejected";
  application.rejectionReason = body.reason.trim();
  application.reviewedAt = new Date().toISOString();
  const user = getDb().users.find((item) => item._id === ctx.params.id);
  if (!user) throw notFound("User not found.");
  return { data: { user } };
}

function adminProductsHandler(ctx: MockCtx): MockResult {
  requireAdmin(ctx);
  const q = ctx.query.get("q")?.trim().toLowerCase();
  const status = ctx.query.get("status");
  const category = ctx.query.get("category");
  let products = [...getDb().products];
  if (q) products = products.filter((product) => `${product.name} ${product.sellerName}`.toLowerCase().includes(q));
  if (status) products = products.filter((product) => product.status === status);
  if (category) products = products.filter((product) => product.category === category);
  const { page, limit } = parsePaging(ctx.query, DEFAULT_PAGE_SIZES.dashboardTables);
  const paged = paginate(products, page, limit);
  return {
    data: {
      products: paged.rows,
      pagination: { total: paged.total, page, limit, totalPages: paged.totalPages },
    },
  };
}

function moderateAdminProductHandler(action: "approve" | "reject" | "archive" | "restore" | "delete") {
  return (ctx: MockCtx): MockResult => {
    requireAdmin(ctx);
    const products = getDb().products;
    const index = products.findIndex((product) => product._id === ctx.params.id);
    if (index < 0) throw notFound("Product not found.");
    if (action === "delete") {
      products.splice(index, 1);
      return { data: { deleted: true } };
    }
    const product = products[index];
    if (action === "reject") {
      const body = typeof ctx.body === "object" && ctx.body !== null ? ctx.body as { reason?: unknown } : {};
      if (typeof body.reason !== "string" || body.reason.trim().length < 5 || body.reason.trim().length > 500) {
        throw validationError("reason must contain 5–500 characters.");
      }
      product.status = "rejected";
      product.rejectionReason = body.reason.trim();
    } else if (action === "approve") {
      product.status = "approved";
      product.rejectionReason = null;
    } else if (action === "archive") {
      product.status = "archived";
    } else {
      product.status = "pending";
      product.rejectionReason = null;
    }
    product.updatedAt = new Date().toISOString();
    return { data: { product } };
  };
}

function adminOrdersHandler(ctx: MockCtx): MockResult {
  requireAdmin(ctx);
  const q = ctx.query.get("q")?.trim().toLowerCase();
  const status = ctx.query.get("status");
  let orders = [...mockOrders];
  if (q) {
    orders = orders.filter((order) =>
      `${order.orderNo} ${order._id} ${order.buyerEmail}`.toLowerCase().includes(q),
    );
  }
  if (status) orders = orders.filter((order) => order.status === status);
  const { page, limit } = parsePaging(ctx.query, DEFAULT_PAGE_SIZES.dashboardTables);
  const paged = paginate(orders, page, limit);
  return {
    data: {
      orders: paged.rows,
      pagination: { total: paged.total, page, limit, totalPages: paged.totalPages },
    },
  };
}

function adminOrderDetailHandler(ctx: MockCtx): MockResult {
  requireAdmin(ctx);
  const order = mockOrders.find(
    (item) => item._id === ctx.params.id || item.orderNo === ctx.params.id,
  );
  if (!order) throw notFound("Order not found.");
  return { data: { order } };
}

function adminPaymentsHandler(ctx: MockCtx): MockResult {
  requireAdmin(ctx);
  const q = ctx.query.get("q")?.trim().toLowerCase();
  const status = ctx.query.get("status");
  let payments: PaymentSummary[] = mockOrders.map((order) => ({
    transactionId: order.payment.transactionId || `pending_${order._id.slice(-6)}`,
    orderNo: order.orderNo,
    buyer: { name: order.buyerName, email: order.buyerEmail },
    gateway: "stripe",
    amount: order.payment.amount,
    currency: order.currency,
    status: order.payment.status,
    validatedAt: order.payment.validatedAt,
  }));
  if (q) payments = payments.filter((payment) => `${payment.transactionId} ${payment.orderNo}`.toLowerCase().includes(q));
  if (status) payments = payments.filter((payment) => payment.status === status);
  const { page, limit } = parsePaging(ctx.query, DEFAULT_PAGE_SIZES.dashboardTables);
  const paged = paginate(payments, page, limit);
  return {
    data: {
      payments: paged.rows,
      pagination: { total: paged.total, page, limit, totalPages: paged.totalPages },
    },
  };
}

function adminReviewsHandler(ctx: MockCtx): MockResult {
  requireAdmin(ctx);
  const status = ctx.query.get("status");
  const productId = ctx.query.get("productId");
  const ratingRaw = ctx.query.get("rating");
  let reviews = [...getDb().reviews];
  if (status) reviews = reviews.filter((review) => review.status === status);
  if (productId) reviews = reviews.filter((review) => review.productId === productId);
  if (ratingRaw) {
    const rating = Number(ratingRaw);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw validationError("rating must be 1–5.");
    reviews = reviews.filter((review) => review.rating === rating);
  }
  const { page, limit } = parsePaging(ctx.query, DEFAULT_PAGE_SIZES.dashboardTables);
  const paged = paginate(reviews, page, limit);
  return {
    data: {
      reviews: paged.rows,
      pagination: { total: paged.total, page, limit, totalPages: paged.totalPages },
    },
  };
}

function removeAdminReviewHandler(ctx: MockCtx): MockResult {
  requireAdmin(ctx);
  const review = getDb().reviews.find((item) => item._id === ctx.params.id);
  if (!review) throw notFound("Review not found.");
  const body = typeof ctx.body === "object" && ctx.body !== null ? ctx.body as { reason?: unknown } : {};
  if (typeof body.reason !== "string" || body.reason.trim().length < 5 || body.reason.trim().length > 500) {
    throw validationError("reason must contain 5–500 characters.");
  }
  review.status = "removed";
  review.removalReason = body.reason.trim();
  review.removedAt = new Date().toISOString();
  review.updatedAt = new Date().toISOString();
  recomputeMockRating(review.productId);
  return { data: { review } };
}

function restoreAdminReviewHandler(ctx: MockCtx): MockResult {
  requireAdmin(ctx);
  const review = getDb().reviews.find((item) => item._id === ctx.params.id);
  if (!review) throw notFound("Review not found.");
  review.status = "active";
  review.removalReason = null;
  review.removedAt = null;
  review.updatedAt = new Date().toISOString();
  recomputeMockRating(review.productId);
  return { data: { review } };
}

function adminUserDetailHandler(ctx: MockCtx): MockResult {
  requireAdmin(ctx);
  const user = getDb().users.find((item) => item._id === ctx.params.id);
  if (!user) throw notFound("User not found.");
  return { data: { user } };
}

function adminProductDetailHandler(ctx: MockCtx): MockResult {
  requireAdmin(ctx);
  const product = getDb().products.find((item) => item._id === ctx.params.id);
  if (!product) throw notFound("Product not found.");
  return { data: { product } };
}

/* ------------------------------------------------------------------ *
 * Wishlist
 * ------------------------------------------------------------------ */

type ProductIdBody = { productId?: unknown };

function wishlistListHandler(ctx: MockCtx): MockResult {
  const user = requireUser(ctx.headers);
  if (user.role !== "buyer") {
    throw new ApiError(403, "FORBIDDEN", "Only buyer accounts can use the wishlist.");
  }
  const ids = user.wishlist ?? [];
  const products = getDb()
    .products.filter(
      (product) => product.status === "approved" && ids.includes(product._id),
    );
  return { data: { products } };
}

function wishlistAddHandler(ctx: MockCtx): MockResult {
  const user = requireUser(ctx.headers);
  if (user.role !== "buyer") {
    throw new ApiError(403, "FORBIDDEN", "Only buyer accounts can use the wishlist.");
  }
  const body: ProductIdBody =
    typeof ctx.body === "object" && ctx.body !== null
      ? (ctx.body as ProductIdBody)
      : {};
  if (typeof body.productId !== "string" || !OBJECT_ID.test(body.productId)) {
    throw validationError("productId must be a 24-character id.");
  }
  const product = getDb().products.find(
    (candidate) =>
      candidate._id === body.productId &&
      candidate.status === "approved",
  );
  if (!product) throw notFound("Product not found.");

  user.wishlist = [...new Set([...(user.wishlist ?? []), product._id])];
  return { data: { productIds: user.wishlist } };
}

function wishlistRemoveHandler(ctx: MockCtx): MockResult {
  const user = requireUser(ctx.headers);
  if (user.role !== "buyer") {
    throw new ApiError(403, "FORBIDDEN", "Only buyer accounts can use the wishlist.");
  }
  const productId = ctx.params.productId;
  user.wishlist = (user.wishlist ?? []).filter((id) => id !== productId);
  return { data: { productIds: user.wishlist } };
}

/* ------------------------------------------------------------------ *
 * Seller applications
 * ------------------------------------------------------------------ */

type ApplicationBody = {
  storeName?: unknown;
  storeDescription?: unknown;
  website?: unknown;
  motivation?: unknown;
};

function applicationSubmitHandler(ctx: MockCtx): MockResult {
  const user = requireUser(ctx.headers);
  if (user.role !== "buyer") {
    throw new ApiError(403, "FORBIDDEN", "Only buyer accounts can apply.");
  }

  const existing = getDb().applications.find((item) => item.userId === user._id);
  if (existing?.status === "pending") {
    throw new ApiError(409, "CONFLICT", "A seller application is already pending.");
  }
  if (existing?.status === "approved") {
    throw new ApiError(409, "CONFLICT", "Your seller application has already been approved.");
  }

  const body: ApplicationBody =
    typeof ctx.body === "object" && ctx.body !== null
      ? (ctx.body as ApplicationBody)
      : {};
  if (typeof body.storeName !== "string" || body.storeName.trim().length < 3 || body.storeName.trim().length > 80) {
    throw validationError("storeName must contain 3–80 characters.");
  }
  if (typeof body.storeDescription !== "string" || body.storeDescription.trim().length < 10 || body.storeDescription.trim().length > 1000) {
    throw validationError("storeDescription must contain 10–1000 characters.");
  }
  if (body.website !== undefined && body.website !== null && typeof body.website !== "string") {
    throw validationError("website must be a URL.");
  }
  if (typeof body.website === "string" && body.website.trim()) {
    try {
      const url = new URL(body.website);
      if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error();
    } catch {
      throw validationError("website must be a valid URL.");
    }
  }
  if (body.motivation !== undefined && (typeof body.motivation !== "string" || body.motivation.length > 1000)) {
    throw validationError("motivation must contain at most 1000 characters.");
  }

  const now = new Date().toISOString();
  const application = {
    userId: user._id,
    user: { _id: user._id, name: user.name, email: user.email, image: user.image },
    status: "pending" as const,
    storeName: body.storeName.trim(),
    storeDescription: body.storeDescription.trim(),
    website: typeof body.website === "string" && body.website.trim() ? body.website.trim() : null,
    motivation: typeof body.motivation === "string" ? body.motivation.trim() : null,
    submittedAt: now,
    reviewedAt: null,
    reviewedBy: null,
    rejectionReason: null,
  };

  const index = getDb().applications.findIndex((item) => item.userId === user._id);
  if (index >= 0) getDb().applications[index] = application;
  else getDb().applications.push(application);
  user.sellerApplication = application;

  return { data: { application }, message: "Seller application submitted." };
}

/* ------------------------------------------------------------------ *
 * Reviews CRUD
 * ------------------------------------------------------------------ */

function ownReviewsHandler(ctx: MockCtx): MockResult {
  const user = requireUser(ctx.headers);
  if (user.role !== "buyer") {
    throw new ApiError(403, "FORBIDDEN", "Only buyer accounts can manage reviews.");
  }
  const { page, limit } = parsePaging(ctx.query, DEFAULT_PAGE_SIZES.buyerLists);
  const own = getDb().reviews
    .filter(
      (review) =>
        review.status !== "removed" &&
        ((review.buyerId !== undefined && review.buyerId === user._id) ||
          review.buyerName === user.name),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const { rows, total, totalPages } = paginate(own, page, limit);
  return {
    data: {
      reviews: rows.map(toPublicReview),
      pagination: { total, page, limit, totalPages },
    },
  };
}

type ReviewWriteBody = { productId?: unknown; rating?: unknown; comment?: unknown };

function recomputeMockRating(productId: string) {
  const store = getDb();
  const product = store.products.find((item) => item._id === productId);
  if (!product) return;
  const active = store.reviews.filter(
    (review) => review.productId === productId && review.status === "active",
  );
  const avg = active.length
    ? active.reduce((sum, review) => sum + review.rating, 0) / active.length
    : 0;
  product.rating = {
    avg: Math.round(avg * 10) / 10,
    count: active.length,
  };
  product.updatedAt = new Date().toISOString();
}

function createReviewHandler(ctx: MockCtx): MockResult {
  const user = requireUser(ctx.headers);
  if (user.role !== "buyer") {
    throw new ApiError(403, "FORBIDDEN", "Only buyer accounts can create reviews.");
  }
  const body: ReviewWriteBody =
    typeof ctx.body === "object" && ctx.body !== null
      ? (ctx.body as ReviewWriteBody)
      : {};
  if (typeof body.productId !== "string" || !OBJECT_ID.test(body.productId)) {
    throw validationError("productId must be a 24-character id.");
  }
  if (
    typeof body.rating !== "number" ||
    !Number.isInteger(body.rating) ||
    body.rating < 1 ||
    body.rating > 5
  ) {
    throw validationError("rating must be an integer between 1 and 5.");
  }
  if (
    typeof body.comment !== "string" ||
    body.comment.trim().length < 2 ||
    body.comment.trim().length > 1000
  ) {
    throw validationError("comment must contain 2–1000 characters.");
  }

  const product = getDb().products.find(
    (item) => item._id === body.productId && item.status === "approved",
  );
  if (!product) throw notFound("Product not found.");
  if (product.sellerId === user._id) {
    throw new ApiError(403, "FORBIDDEN", "You cannot review your own product.");
  }
  if (
    getDb().reviews.some(
      (review) =>
        review.productId === product._id &&
        review.status === "active" &&
        ((review.buyerId !== undefined && review.buyerId === user._id) ||
          review.buyerName === user.name),
    )
  ) {
    throw new ApiError(409, "CONFLICT", "You have already reviewed this product.");
  }

  const now = new Date().toISOString();
  const review: Review = {
    _id: `675f50cc2b3c4d5e6f7a8f${String(getDb().reviews.length + 1).padStart(2, "0")}`,
    productId: product._id,
    productTitle: product.name,
    buyerId: user._id,
    buyerName: user.name,
    buyerImage: user.image,
    rating: body.rating as 1 | 2 | 3 | 4 | 5,
    comment: body.comment.trim(),
    status: "active",
    createdAt: now,
    updatedAt: now,
  };
  getDb().reviews.push(review);
  recomputeMockRating(product._id);
  return {
    data: {
      review: toPublicReview(review),
      productRating: product.rating,
    },
  };
}

function patchReviewHandler(ctx: MockCtx): MockResult {
  const user = requireUser(ctx.headers);
  if (user.role !== "buyer") {
    throw new ApiError(403, "FORBIDDEN", "Only buyer accounts can manage reviews.");
  }
  const review = getDb().reviews.find((item) => item._id === ctx.params.id);
  if (!review || review.status === "removed") throw notFound("Review not found.");
  if (
    (review.buyerId !== undefined && review.buyerId !== user._id) ||
    (review.buyerId === undefined && review.buyerName !== user.name)
  ) {
    throw new ApiError(403, "FORBIDDEN", "You can only edit your own review.");
  }

  const body: ReviewWriteBody =
    typeof ctx.body === "object" && ctx.body !== null
      ? (ctx.body as ReviewWriteBody)
      : {};
  if (body.rating === undefined && body.comment === undefined) {
    throw validationError("Provide at least one field to update.");
  }
  if (
    body.rating !== undefined &&
    (typeof body.rating !== "number" ||
      !Number.isInteger(body.rating) ||
      body.rating < 1 ||
      body.rating > 5)
  ) {
    throw validationError("rating must be an integer between 1 and 5.");
  }
  if (
    body.comment !== undefined &&
    (typeof body.comment !== "string" ||
      body.comment.trim().length < 2 ||
      body.comment.trim().length > 1000)
  ) {
    throw validationError("comment must contain 2–1000 characters.");
  }

  if (body.rating !== undefined) review.rating = body.rating as 1 | 2 | 3 | 4 | 5;
  if (body.comment !== undefined) review.comment = body.comment.trim();
  review.updatedAt = new Date().toISOString();
  recomputeMockRating(review.productId);
  return { data: { review: toPublicReview(review) } };
}

function deleteReviewHandler(ctx: MockCtx): MockResult {
  const user = requireUser(ctx.headers);
  if (user.role !== "buyer") {
    throw new ApiError(403, "FORBIDDEN", "Only buyer accounts can manage reviews.");
  }
  const review = getDb().reviews.find((item) => item._id === ctx.params.id);
  if (!review || review.status === "removed") throw notFound("Review not found.");
  if (
    (review.buyerId !== undefined && review.buyerId !== user._id) ||
    (review.buyerId === undefined && review.buyerName !== user.name)
  ) {
    throw new ApiError(403, "FORBIDDEN", "You can only delete your own review.");
  }
  getDb().reviews.splice(getDb().reviews.indexOf(review), 1);
  recomputeMockRating(review.productId);
  return { data: { deleted: true } };
}

/* ------------------------------------------------------------------ *
 * Table — literals before `:params`.
 * ------------------------------------------------------------------ */

export const mockRoutes: MockRoute[] = [
  { method: "GET", pattern: "/api/admin/stats", handler: adminStatsHandler },
  { method: "GET", pattern: "/api/admin/users", handler: adminUsersHandler },
  { method: "GET", pattern: "/api/admin/users/:id", handler: adminUserDetailHandler },
  { method: "PATCH", pattern: "/api/admin/users/:id/role", handler: changeAdminUserRoleHandler },
  { method: "PATCH", pattern: "/api/admin/users/:id/status", handler: changeAdminUserStatusHandler },
  { method: "GET", pattern: "/api/admin/seller-applications", handler: adminApplicationsHandler },
  { method: "PATCH", pattern: "/api/admin/seller-applications/:id/approve", handler: approveAdminApplicationHandler },
  { method: "PATCH", pattern: "/api/admin/seller-applications/:id/reject", handler: rejectAdminApplicationHandler },
  { method: "GET", pattern: "/api/admin/products", handler: adminProductsHandler },
  { method: "GET", pattern: "/api/admin/products/:id", handler: adminProductDetailHandler },
  { method: "PATCH", pattern: "/api/admin/products/:id/approve", handler: moderateAdminProductHandler("approve") },
  { method: "PATCH", pattern: "/api/admin/products/:id/reject", handler: moderateAdminProductHandler("reject") },
  { method: "PATCH", pattern: "/api/admin/products/:id/archive", handler: moderateAdminProductHandler("archive") },
  { method: "PATCH", pattern: "/api/admin/products/:id/restore", handler: moderateAdminProductHandler("restore") },
  { method: "DELETE", pattern: "/api/admin/products/:id", handler: moderateAdminProductHandler("delete") },
  { method: "GET", pattern: "/api/admin/orders", handler: adminOrdersHandler },
  { method: "GET", pattern: "/api/admin/orders/:id", handler: adminOrderDetailHandler },
  { method: "GET", pattern: "/api/admin/payments", handler: adminPaymentsHandler },
  { method: "GET", pattern: "/api/admin/reviews", handler: adminReviewsHandler },
  { method: "DELETE", pattern: "/api/admin/reviews/:id", handler: removeAdminReviewHandler },
  { method: "PATCH", pattern: "/api/admin/reviews/:id/restore", handler: restoreAdminReviewHandler },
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
  { method: "POST", pattern: "/api/ai/recommendations", handler: aiRecommendationsHandler },
  { method: "POST", pattern: "/api/orders/checkout", handler: checkoutHandler },
  { method: "GET", pattern: "/api/orders", handler: ownOrdersHandler },
  { method: "GET", pattern: "/api/orders/:id", handler: ownOrderDetailHandler },
  { method: "GET", pattern: "/api/payments/status", handler: paymentStatusHandler },
  { method: "GET", pattern: "/api/users/me/wishlist", handler: wishlistListHandler },
  { method: "POST", pattern: "/api/users/me/wishlist", handler: wishlistAddHandler },
  { method: "DELETE", pattern: "/api/users/me/wishlist/:productId", handler: wishlistRemoveHandler },
  { method: "POST", pattern: "/api/seller-applications", handler: applicationSubmitHandler },
  { method: "GET", pattern: "/api/reviews/me", handler: ownReviewsHandler },
  { method: "POST", pattern: "/api/reviews", handler: createReviewHandler },
  { method: "PATCH", pattern: "/api/reviews/:id", handler: patchReviewHandler },
  { method: "DELETE", pattern: "/api/reviews/:id", handler: deleteReviewHandler },
  { method: "GET", pattern: "/api/seller/stats", handler: sellerStatsHandler },
  { method: "GET", pattern: "/api/seller/products", handler: sellerProductsHandler },
  { method: "POST", pattern: "/api/seller/products", handler: createSellerProductHandler },
  { method: "GET", pattern: "/api/seller/products/:id", handler: sellerProductDetailHandler },
  { method: "PATCH", pattern: "/api/seller/products/:id", handler: updateSellerProductHandler },
  { method: "DELETE", pattern: "/api/seller/products/:id", handler: deleteSellerProductHandler },
  { method: "GET", pattern: "/api/seller/sales", handler: sellerSalesHandler },
  { method: "GET", pattern: "/api/seller/earnings", handler: sellerEarningsHandler },
  { method: "GET", pattern: "/api/users/me", handler: meHandler },
  { method: "GET", pattern: "/api/users/me/stats", handler: buyerStatsHandler },
  { method: "PATCH", pattern: "/api/users/me", handler: patchMeHandler },
  { method: "GET", pattern: "/api/seller-applications/me", handler: applicationStatusHandler },
];
