import type {
  CatalogSort,
  OrderStatus,
  ProductCategory,
  ProductStatus,
  ReviewSort,
  Role,
  UserStatus,
} from "@/types/models";

/**
 * Query-key factory (plan §6.4) — the single source for every key. Never
 * inline key arrays in components; mutations invalidate through these too
 * (the invalidation map lives with each mutation's query module).
 *
 * Shape: hierarchical prefixes so `invalidateQueries({ queryKey:
 * queryKeys.products.root })` wipes a whole family.
 */

/** `GET /api/products` params (plan §10.1 / contract §6.8). */
export type ProductListParams = {
  q?: string;
  category?: ProductCategory;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  software?: string;
  sort?: CatalogSort;
  page?: number;
  limit?: number;
};

export type ProductReviewsParams = {
  page?: number;
  limit?: number;
  sort?: ReviewSort;
};

export type OrderListParams = {
  page?: number;
  limit?: number;
  status?: OrderStatus;
};

export type ReviewListParams = {
  page?: number;
  limit?: number;
  /** Seller reviews filter — own products only (contract §6.14). */
  productId?: string;
  rating?: number;
};

export type AdminUserListParams = {
  q?: string;
  role?: Role;
  status?: UserStatus;
  page?: number;
  limit?: number;
};

export type AdminProductListParams = {
  q?: string;
  status?: ProductStatus;
  category?: ProductCategory;
  page?: number;
  limit?: number;
};

export type AdminOrderListParams = {
  q?: string;
  status?: OrderStatus;
  page?: number;
  limit?: number;
};

export const queryKeys = {
  /** `GET /api/categories` (static — effectively forever fresh). */
  categories: ["categories"] as const,

  products: {
    root: ["products"] as const,
    list: (params: ProductListParams) => ["products", "list", params] as const,
    featured: ["products", "featured"] as const,
    trending: (limit?: number) => ["products", "trending", limit ?? 8] as const,
    recent: (limit?: number) => ["products", "recent", limit ?? 8] as const,
    byIds: (ids: readonly string[]) =>
      ["products", "by-ids", [...ids].sort()] as const,
  },

  product: {
    detail: (id: string) => ["product", "detail", id] as const,
    reviews: (id: string, params: ProductReviewsParams = {}) =>
      ["product", "reviews", id, params] as const,
  },

  sellers: {
    root: ["sellers"] as const,
    featured: (limit?: number) => ["sellers", "featured", limit ?? 6] as const,
    detail: (id: string, page = 1) => ["sellers", "detail", id, page] as const,
  },

  reviews: {
    root: ["reviews"] as const,
    featured: (limit?: number) => ["reviews", "featured", limit ?? 8] as const,
    /** Buyer's own reviews (`GET /api/reviews/me`). */
    me: (params: ReviewListParams = {}) => ["reviews", "me", params] as const,
  },

  users: {
    root: ["users"] as const,
    me: ["users", "me"] as const,
    /** `GET /api/users/me/stats` — buyer dashboard (§5.8a). */
    stats: ["users", "stats"] as const,
    wishlist: ["users", "wishlist"] as const,
    /** `GET /api/seller-applications/me`. */
    application: ["users", "application"] as const,
  },

  orders: {
    root: ["orders"] as const,
    list: (params: OrderListParams = {}) => ["orders", "list", params] as const,
    detail: (id: string) => ["orders", "detail", id] as const,
  },

  /** Success-page poller key (`GET /api/payments/status`). */
  payments: {
    status: (sessionId: string) => ["payments", "status", sessionId] as const,
  },

  seller: {
    root: ["seller"] as const,
    stats: ["seller", "stats"] as const,
    products: (params: AdminProductListParams = {}) =>
      ["seller", "products", params] as const,
    product: (id: string) => ["seller", "product", id] as const,
    sales: (params: OrderListParams = {}) =>
      ["seller", "sales", params] as const,
    earnings: ["seller", "earnings"] as const,
    reviews: (params: ReviewListParams = {}) =>
      ["seller", "reviews", params] as const,
  },

  admin: {
    root: ["admin"] as const,
    stats: ["admin", "stats"] as const,
    users: (params: AdminUserListParams = {}) =>
      ["admin", "users", params] as const,
    user: (id: string) => ["admin", "user", id] as const,
    applications: (params: ReviewListParams & { status?: string } = {}) =>
      ["admin", "applications", params] as const,
    products: (params: AdminProductListParams = {}) =>
      ["admin", "products", params] as const,
    product: (id: string) => ["admin", "product", id] as const,
    orders: (params: AdminOrderListParams = {}) =>
      ["admin", "orders", params] as const,
    order: (id: string) => ["admin", "order", id] as const,
    payments: (params: ReviewListParams & { q?: string; status?: string } = {}) =>
      ["admin", "payments", params] as const,
    reviews: (params: ReviewListParams & { status?: string } = {}) =>
      ["admin", "reviews", params] as const,
    coupons: ["admin", "coupons"] as const,
  },

  ai: {
    recommendations: (query: string, limit?: number) =>
      ["ai", "recommendations", query, limit ?? 6] as const,
  },
} as const;

export type QueryKeys = typeof queryKeys;
