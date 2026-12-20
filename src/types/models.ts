/**
 * Mirrors API contract §5 / `openapi.yaml` `components.schemas` (AGENTS §3).
 * Contract change ⇒ update this file first; grow it as endpoints land.
 * All dates are ISO-8601 strings — the API never sends `Date` objects.
 */

import type { Pagination } from "@/types/api";

export type { Pagination };

/** §3.1 roles. */
export type Role = "buyer" | "seller" | "admin";
export type UserStatus = "active" | "blocked";

/** §4.5 category enum. */
export type ProductCategory =
  | "website-templates"
  | "ui-kits"
  | "source-code"
  | "graphics"
  | "illustrations"
  | "e-books"
  | "presentations"
  | "icons"
  | "fonts"
  | "photos"
  | "other";

/** §4.5 catalog sort enum (default `newest`). */
export type CatalogSort =
  | "price_asc"
  | "price_desc"
  | "newest"
  | "best_selling"
  | "rating";

/** §6.8 review-list sort enum (default `newest`). */
export type ReviewSort = "newest" | "oldest" | "rating_desc";

export type ProductStatus = "pending" | "approved" | "rejected" | "archived";
export type OrderStatus = "pending" | "paid" | "failed" | "cancelled";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type ReviewStatus = "active" | "removed";
export type ApplicationStatus = "none" | "pending" | "approved" | "rejected";

/** §5.6 */
export type Category = { value: ProductCategory; label: string };

/** Aggregated rating on products and sellers. */
export type Rating = { avg: number; count: number };

/** §5.1 — response projection; admin-only extras are stripped for other roles. */
export type User = {
  _id: string;
  name: string;
  email: string;
  role: Role;
  status: UserStatus;
  /** Admin-only (§6.9): set when blocked, cleared on unblock. */
  blockReason?: string | null;
  image: string | null;
  phone: string | null;
  bio: string | null;
  storeName: string | null;
  storeDescription: string | null;
  /** Embedded per the contract; also readable from `GET /api/seller-applications/me`. */
  sellerApplication?: SellerApplication;
  wishlist?: string[];
  createdAt: string;
  updatedAt: string;
};

/** §5.2 — public/list projection (no `fullDescription`). */
export type ProductSummary = {
  _id: string;
  sellerId: string;
  sellerName: string;
  name: string;
  category: ProductCategory;
  software: string | null;
  shortDescription: string;
  thumbnail: string;
  previewImages: string[];
  regularPrice: number;
  discountPrice: number | null;
  effectivePrice: number;
  tags: string[];
  rating: Rating;
  totalSales: number;
  /** Public callers only ever see `approved`. */
  status: "approved";
  createdAt: string;
};

/** §5.2 — full product; owner/admin audiences receive the extra fields below. */
export type Product = {
  _id: string;
  sellerId: string;
  sellerName: string;
  name: string;
  category: ProductCategory;
  software: string | null;
  shortDescription: string;
  /** Markdown — render through the sanitized pipeline, never raw HTML. */
  fullDescription: string;
  thumbnail: string;
  previewImages: string[];
  regularPrice: number;
  discountPrice: number | null;
  effectivePrice: number;
  tags: string[];
  status: ProductStatus;
  rejectionReason?: string | null;
  reviewedAt?: string | null;
  reviewedBy?: string | null;
  versions?: { version: number; note: string; at: string }[];
  rating: Rating;
  totalSales: number;
  createdAt: string;
  updatedAt: string;
};

/** §5.3 — one line of an order (money snapshots taken at purchase time). */
export type OrderItem = {
  productId: string;
  title: string;
  thumbnail: string;
  category: ProductCategory;
  sellerId: string;
  sellerName: string;
  unitPrice: number;
  unitPricePaid: number;
  quantity: number;
  /** 10% platform commission snapshot. */
  commissionAmount: number;
  /** 90% seller net snapshot. */
  netAmount: number;
};

/** §5.3 — only webhook/server verification writes `paid`. */
export type Payment = {
  gateway: "stripe";
  status: PaymentStatus;
  amount: number;
  currency: string;
  transactionId: string;
  validatedAt: string | null;
  failureReason: string;
};

/** §5.3 */
export type Order = {
  _id: string;
  orderNo: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  items: OrderItem[];
  subtotal: number;
  discountTotal: number;
  total: number;
  currency: string;
  status: OrderStatus;
  payment: Payment;
  /** Present only when a coupon was applied (optional feature). */
  coupon?: { code: string; type: "percent" | "fixed"; value: number; amount: number };
  createdAt: string;
  updatedAt: string;
};

/** §5.4 — projections strip fields per audience (public: no `buyerId`/`orderId`). */
export type Review = {
  _id: string;
  productId: string;
  productTitle: string;
  buyerId?: string;
  buyerName: string;
  buyerImage: string | null;
  orderId?: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  status: ReviewStatus;
  removalReason?: string | null;
  removedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

/** §5.5 */
export type SellerApplication = {
  userId: string;
  /** Included for admin views; the submitter omits it (it is themselves). */
  user?: { _id: string; name: string; email: string; image: string | null };
  status: ApplicationStatus;
  storeName: string;
  storeDescription: string;
  website: string | null;
  motivation: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  rejectionReason: string | null;
};

/** §6.9 — public store profile. */
export type SellerPublic = {
  _id: string;
  name: string;
  storeName: string;
  storeDescription: string | null;
  image: string | null;
  bio: string | null;
  productCount: number;
  averageRating: number | null;
};

/** §5.7 — cart is client-held; the server re-reads prices at checkout. */
export type CartItem = { productId: string; quantity: number };

/** §5.8a — buyer dashboard overview. */
export type BuyerStats = {
  overview: {
    totalPurchases: number;
    totalSpent: number;
    purchasedProducts: number;
    totalReviews: number;
  };
  recentPurchases: {
    orderNo: string;
    createdAt: string;
    total: number;
    paymentStatus: PaymentStatus;
    orderStatus: OrderStatus;
    itemCount: number;
  }[];
};

/** §5.8b — seller dashboard overview. */
export type SellerStats = {
  overview: {
    totalProducts: number;
    approved: number;
    pending: number;
    rejected: number;
    totalSales: number;
    grossEarnings: number;
    commission: number;
    netEarnings: number;
    averageRating: number | null;
  };
  monthlySales: { month: string; units: number; gross: number; net: number }[];
  bestSellers: {
    productId: string;
    title: string;
    thumbnail: string;
    totalSales: number;
  }[];
};

export type SellerSale = {
  orderNo: string;
  productId: string;
  title: string;
  thumbnail: string;
  purchasedAt: string;
  quantity: number;
  gross: number;
  commission: number;
  net: number;
};

export type SellerEarnings = {
  summary: {
    grossSales: number;
    commission: number;
    netEarnings: number;
    currency: "usd";
    paidItems: number;
  };
  history: {
    orderNo: string;
    date: string;
    productId: string;
    title: string;
    gross: number;
    commission: number;
    net: number;
  }[];
};

export type PaymentSummary = {
  transactionId: string;
  orderNo: string;
  buyer: { name: string; email: string };
  gateway: "stripe";
  amount: number;
  currency: string;
  status: PaymentStatus;
  validatedAt: string | null;
};

/**
 * §6.11 — optional coupon feature. Definitions are embedded on the platform
 * admin's `user.platform.coupons` (no seventh collection — AGENTS §2).
 */
export type Coupon = {
  _id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  expiresAt: string;
  usageLimit: number;
  usedCount: number;
  active: boolean;
};

/** §5.8c — admin dashboard overview. */
export type AdminStats = {
  totals: {
    users: number;
    sellers: number;
    buyers: number;
    admins: number;
    products: number;
    pendingApprovals: number;
    orders: number;
    verifiedRevenue: number;
  };
  monthlySales: { month: string; orders: number; revenue: number }[];
  monthlyRegistrations: { month: string; count: number }[];
  categoryDistribution: { category: ProductCategory; count: number }[];
};
