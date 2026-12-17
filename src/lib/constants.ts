/**
 * Runtime enum/limit lists mirroring the API contract (§4.1/§4.5) — the
 * single location for constant data (AGENTS §3). Types live in
 * `types/models.ts`; these arrays are typed against them so an invalid
 * entry fails the build.
 */
import type {
  CatalogSort,
  ProductCategory,
  ReviewSort,
} from "@/types/models";

/** §4.5 category enum with display labels (filter panel, dropdowns). */
export const CATEGORIES: readonly { value: ProductCategory; label: string }[] =
  [
    { value: "website-templates", label: "Website Templates" },
    { value: "ui-kits", label: "UI Kits" },
    { value: "source-code", label: "Source Code" },
    { value: "graphics", label: "Graphics" },
    { value: "illustrations", label: "Illustrations" },
    { value: "e-books", label: "E-books" },
    { value: "presentations", label: "Presentations" },
    { value: "icons", label: "Icons" },
    { value: "fonts", label: "Fonts" },
    { value: "photos", label: "Photos" },
    { value: "other", label: "Other" },
  ];

/** §4.5 catalog sort enum (default `newest`). */
export const CATALOG_SORTS: readonly CatalogSort[] = [
  "price_asc",
  "price_desc",
  "newest",
  "best_selling",
  "rating",
];

export const SORT_LABELS: Record<CatalogSort, string> = {
  price_asc: "Price: low to high",
  price_desc: "Price: high to low",
  newest: "Newest first",
  best_selling: "Best selling",
  rating: "Highest rated",
};

/** §6.8 review-list sort enum (default `newest`). */
export const REVIEW_SORTS: readonly ReviewSort[] = [
  "newest",
  "oldest",
  "rating_desc",
];

/** §4.1 default page sizes per endpoint family. */
export const DEFAULT_PAGE_SIZES = {
  /** `GET /api/products` (§6.8) */
  catalog: 12,
  /** Product detail reviews (§6.8) */
  productReviews: 10,
  /** Buyer orders / my reviews (§6.10/6.13) */
  buyerLists: 10,
  /** Seller/admin tables (§6.14/6.15) */
  dashboardTables: 10,
} as const;

/** §4.1 hard bounds. */
export const PAGE_LIMIT_MAX = 50;

/** §6.8 `GET /api/products/by-ids` accepts 1–3 ids (cart chunk size, R6). */
export const BY_IDS_MAX = 3;
