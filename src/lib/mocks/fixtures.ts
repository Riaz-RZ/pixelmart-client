import type { Product, Review, User } from "@/types/models";

/**
 * Deterministic seed data for the contract mock adapter (plan §5.2 / R1).
 * Shapes follow `openapi.yaml` exactly; ids are stable 24-hex strings so
 * links, `by-ids` chunks and detail routes behave like production.
 *
 * Images: `images.unsplash.com` (allowlisted in `next.config.ts`).
 */

const photo = (id: string, w = 640, h = 400) =>
  `https://images.unsplash.com/${id}?w=${w}&h=${h}&fit=crop&q=80`;

/** Secondary gallery image pool — rotated so previews aren't identical. */
const GALLERY_PHOTOS = [
  "photo-1519389950473-47ba0277781c",
  "photo-1522199755839-a2bacb67c546",
  "photo-1531403009284-440f080d1e12",
  "photo-1541462608143-67571c6738dd",
];

export const SEED_USERS: User[] = [
  {
    _id: "675f0c1a2b3c4d5e6f7a8b01",
    name: "Rafi Ahmed",
    email: "rafi@example.com",
    role: "seller",
    status: "active",
    image: photo("photo-1507003211169-0a1dd7228f2d", 200, 200),
    phone: "+8801700000001",
    bio: "UI kit author shipping production-ready Figma systems.",
    storeName: "Rafi Designs",
    storeDescription: "Pixel-perfect UI kits and templates.",
    createdAt: "2026-10-01T08:00:00.000Z",
    updatedAt: "2026-11-03T12:00:00.000Z",
  },
  {
    _id: "675f0c1a2b3c4d5e6f7a8b02",
    name: "Nusrat Jahan",
    email: "nusrat@example.com",
    role: "seller",
    status: "active",
    image: photo("photo-1494790108377-be9c29b29330", 200, 200),
    phone: null,
    bio: "Illustrator and graphic designer.",
    storeName: "Pixel Studio",
    storeDescription: "Illustrations, graphics and photo packs.",
    createdAt: "2026-10-02T08:00:00.000Z",
    updatedAt: "2026-11-12T09:30:00.000Z",
  },
  {
    _id: "675f0c1a2b3c4d5e6f7a8b03",
    name: "Chen Wei",
    email: "chen@example.com",
    role: "seller",
    status: "active",
    image: photo("photo-1500648767791-00dcc994a43e", 200, 200),
    phone: null,
    bio: "Type designer and icon maker.",
    storeName: "Type Foundry Co",
    storeDescription: "Icons, fonts and presentation assets.",
    createdAt: "2026-10-03T08:00:00.000Z",
    updatedAt: "2026-11-01T16:45:00.000Z",
  },
  {
    _id: "675f0c1a2b3c4d5e6f7a8b04",
    name: "Ada Admin",
    email: "admin@pixelmart.dev",
    role: "admin",
    status: "active",
    image: null,
    phone: null,
    bio: null,
    storeName: null,
    storeDescription: null,
    createdAt: "2026-09-28T08:00:00.000Z",
    updatedAt: "2026-09-28T08:00:00.000Z",
  },
  {
    _id: "675f0c1a2b3c4d5e6f7a8b05",
    name: "Sara Rahman",
    email: "sara@example.com",
    role: "buyer",
    status: "active",
    image: photo("photo-1438761681033-6461ffad8d80", 200, 200),
    phone: null,
    bio: null,
    storeName: null,
    storeDescription: null,
    createdAt: "2026-10-10T08:00:00.000Z",
    updatedAt: "2026-10-10T08:00:00.000Z",
  },
];

/** One thumbnail per product index (see `SEED_PRODUCTS`). */
const PRODUCT_PHOTOS = [
  "photo-1551288049-bebda4e38f71", // c01 analytics dashboard
  "photo-1517694712202-14dd9538aa97", // c02 laptop code
  "photo-1618005182384-a83a8bd57fbe", // c03 abstract shapes
  "photo-1561070791-2526d30994b5", // c04 colorful art
  "photo-1461749280684-dccba630e2f6", // c05 code monitor
  "photo-1620641788421-7a1c342ea42e", // c06 gradient
  "photo-1541462608143-67571c6738dd", // c07 notebook
  "photo-1519389950473-47ba0277781c", // c08 team tech
  "photo-1587440871875-191322ee64b0", // c09 ui design
  "photo-1559028012-481c04fa702d", // c10 mobile ui
  "photo-1555066931-4365d14bab8c", // c11 code dark
  "photo-1522199755839-a2bacb67c546", // c12 desk laptop
  "photo-1531403009284-440f080d1e12", // c13 design workspace
  "photo-1498050108023-c5249f4df085", // c14 macbook code
  "photo-1550439062-609e1531270e", // c15 code
];

type ProductSeed = Pick<
  Product,
  | "_id"
  | "sellerId"
  | "sellerName"
  | "name"
  | "category"
  | "shortDescription"
  | "regularPrice"
  | "rating"
  | "totalSales"
  | "createdAt"
> &
  Partial<
    Pick<
      Product,
      | "software"
      | "discountPrice"
      | "tags"
      | "status"
      | "rejectionReason"
    >
  >;

function markdown(name: string, short: string): string {
  return [
    `## ${name}`,
    "",
    short,
    "",
    "### What's included",
    "",
    "- Layered, well-organized source files",
    "- Responsive layouts verified at 360 / 768 / 1280",
    "- Quick-start documentation",
    "- Free lifetime updates",
    "",
    "### License",
    "",
    "Royalty-free license for personal and commercial projects. Reselling the",
    "source files as your own product is not allowed.",
  ].join("\n");
}

function makeProduct(index: number, seed: ProductSeed): Product {
  const thumbnail = photo(PRODUCT_PHOTOS[index % PRODUCT_PHOTOS.length]);
  return {
    software: null,
    discountPrice: null,
    tags: [],
    status: "approved",
    rejectionReason: null,
    reviewedAt: null,
    reviewedBy: null,
    ...seed,
    thumbnail,
    fullDescription: markdown(seed.name, seed.shortDescription),
    previewImages: [
      thumbnail,
      photo(GALLERY_PHOTOS[index % GALLERY_PHOTOS.length], 1280, 720),
    ],
    effectivePrice: seed.discountPrice ?? seed.regularPrice,
    updatedAt: seed.createdAt,
  };
}

/**
 * 15 approved products across 9 categories (page 2 exists at the default
 * limit of 12), plus one `pending` and one `rejected` product proving that
 * public endpoints only ever expose `approved`.
 */
export const SEED_PRODUCTS: Product[] = [
  makeProduct(0, {
    _id: "675f11aa2b3c4d5e6f7a8c01",
    sellerId: "675f0c1a2b3c4d5e6f7a8b01",
    sellerName: "Rafi Designs",
    name: "Nebula Dashboard UI Kit",
    category: "ui-kits",
    software: "Figma",
    shortDescription: "60+ dark-mode dashboard screens.",
    regularPrice: 29,
    discountPrice: 19,
    tags: ["dashboard", "figma", "dark mode"],
    rating: { avg: 4.7, count: 12 },
    totalSales: 47,
    createdAt: "2026-11-05T10:00:00.000Z",
  }),
  makeProduct(1, {
    _id: "675f11aa2b3c4d5e6f7a8c02",
    sellerId: "675f0c1a2b3c4d5e6f7a8b01",
    sellerName: "Rafi Designs",
    name: "Aurora Portfolio Template",
    category: "website-templates",
    software: "HTML",
    shortDescription: "Minimal one-page portfolio for developers.",
    regularPrice: 24,
    tags: ["portfolio", "responsive", "minimal"],
    rating: { avg: 4.5, count: 9 },
    totalSales: 31,
    createdAt: "2026-11-12T10:00:00.000Z",
  }),
  makeProduct(2, {
    _id: "675f11aa2b3c4d5e6f7a8c03",
    sellerId: "675f0c1a2b3c4d5e6f7a8b03",
    sellerName: "Type Foundry Co",
    name: "Prism Icon Pack",
    category: "icons",
    software: "SVG",
    shortDescription: "480 outlined icons in six weights.",
    regularPrice: 12,
    discountPrice: 9,
    tags: ["icons", "svg", "outline"],
    rating: { avg: 4.8, count: 21 },
    totalSales: 88,
    createdAt: "2026-10-20T10:00:00.000Z",
  }),
  makeProduct(3, {
    _id: "675f11aa2b3c4d5e6f7a8c04",
    sellerId: "675f0c1a2b3c4d5e6f7a8b02",
    sellerName: "Pixel Studio",
    name: "Velvet Illustration Set",
    category: "illustrations",
    software: "PNG",
    shortDescription: "30 hand-drawn character illustrations.",
    regularPrice: 39,
    discountPrice: 29,
    tags: ["illustrations", "vector", "characters"],
    rating: { avg: 4.6, count: 7 },
    totalSales: 12,
    createdAt: "2026-11-18T10:00:00.000Z",
  }),
  makeProduct(4, {
    _id: "675f11aa2b3c4d5e6f7a8c05",
    sellerId: "675f0c1a2b3c4d5e6f7a8b01",
    sellerName: "Rafi Designs",
    name: "Quantum Source Boilerplate",
    category: "source-code",
    software: "React",
    shortDescription: "Typed React starter with auth and testing.",
    regularPrice: 49,
    tags: ["react", "typescript", "starter"],
    rating: { avg: 4.4, count: 5 },
    totalSales: 9,
    createdAt: "2026-11-01T10:00:00.000Z",
  }),
  makeProduct(5, {
    _id: "675f11aa2b3c4d5e6f7a8c06",
    sellerId: "675f0c1a2b3c4d5e6f7a8b02",
    sellerName: "Pixel Studio",
    name: "Sunset Gradient Graphics",
    category: "graphics",
    software: "PNG",
    shortDescription: "24 gradient backgrounds — free forever.",
    regularPrice: 0,
    tags: ["gradients", "backgrounds", "free"],
    rating: { avg: 4.2, count: 14 },
    totalSales: 120,
    createdAt: "2026-10-10T10:00:00.000Z",
  }),
  makeProduct(6, {
    _id: "675f11aa2b3c4d5e6f7a8c07",
    sellerId: "675f0c1a2b3c4d5e6f7a8b02",
    sellerName: "Pixel Studio",
    name: "Founder's E-book Playbook",
    category: "e-books",
    software: "PDF",
    shortDescription: "96-page guide to shipping your first product.",
    regularPrice: 19,
    discountPrice: 14,
    tags: ["ebook", "startup", "guide"],
    rating: { avg: 4.9, count: 6 },
    totalSales: 22,
    createdAt: "2026-11-08T10:00:00.000Z",
  }),
  makeProduct(7, {
    _id: "675f11aa2b3c4d5e6f7a8c08",
    sellerId: "675f0c1a2b3c4d5e6f7a8b03",
    sellerName: "Type Foundry Co",
    name: "Monolith Presentation Deck",
    category: "presentations",
    software: "Keynote",
    shortDescription: "40-slide investor deck with charts.",
    regularPrice: 22,
    tags: ["pitch", "deck", "startup"],
    rating: { avg: 4.3, count: 4 },
    totalSales: 7,
    createdAt: "2026-10-28T10:00:00.000Z",
  }),
  makeProduct(8, {
    _id: "675f11aa2b3c4d5e6f7a8c09",
    sellerId: "675f0c1a2b3c4d5e6f7a8b03",
    sellerName: "Type Foundry Co",
    name: "Cipher Typeface",
    category: "fonts",
    software: "OTF",
    shortDescription: "Geometric display family in five weights.",
    regularPrice: 35,
    discountPrice: 28,
    tags: ["typography", "display", "font"],
    rating: { avg: 4.7, count: 11 },
    totalSales: 40,
    createdAt: "2026-11-14T10:00:00.000Z",
  }),
  makeProduct(9, {
    _id: "675f11aa2b3c4d5e6f7a8c10",
    sellerId: "675f0c1a2b3c4d5e6f7a8b01",
    sellerName: "Rafi Designs",
    name: "Pixel Perfect UI Kit Pro",
    category: "ui-kits",
    software: "Figma",
    shortDescription: "Mobile-first kit: 120 screens, light + dark.",
    regularPrice: 59,
    discountPrice: 49,
    tags: ["ui kit", "figma", "mobile"],
    rating: { avg: 4.9, count: 18 },
    totalSales: 65,
    createdAt: "2026-11-16T10:00:00.000Z",
  }),
  makeProduct(10, {
    _id: "675f11aa2b3c4d5e6f7a8c11",
    sellerId: "675f0c1a2b3c4d5e6f7a8b01",
    sellerName: "Rafi Designs",
    name: "Commerce Website Template",
    category: "website-templates",
    software: "Next.js",
    shortDescription: "Storefront template with cart and checkout UI.",
    regularPrice: 79,
    discountPrice: 69,
    tags: ["ecommerce", "nextjs", "storefront"],
    rating: { avg: 4.6, count: 10 },
    totalSales: 26,
    createdAt: "2026-10-15T10:00:00.000Z",
  }),
  makeProduct(11, {
    _id: "675f11aa2b3c4d5e6f7a8c12",
    sellerId: "675f0c1a2b3c4d5e6f7a8b02",
    sellerName: "Pixel Studio",
    name: "Editorial Photo Pack",
    category: "photos",
    software: "JPG",
    shortDescription: "40 workspace photos in editorial style.",
    regularPrice: 29,
    tags: ["photos", "editorial", "blog"],
    rating: { avg: 4.1, count: 8 },
    totalSales: 18,
    createdAt: "2026-11-03T10:00:00.000Z",
  }),
  makeProduct(12, {
    _id: "675f11aa2b3c4d5e6f7a8c13",
    sellerId: "675f0c1a2b3c4d5e6f7a8b03",
    sellerName: "Type Foundry Co",
    name: "Lumen Mockup Collection",
    category: "graphics",
    software: "PSD",
    shortDescription: "18 device mockups with smart objects.",
    regularPrice: 45,
    discountPrice: 35,
    tags: ["mockups", "psd", "devices"],
    rating: { avg: 4.5, count: 13 },
    totalSales: 54,
    createdAt: "2026-10-30T10:00:00.000Z",
  }),
  makeProduct(13, {
    _id: "675f11aa2b3c4d5e6f7a8c14",
    sellerId: "675f0c1a2b3c4d5e6f7a8b02",
    sellerName: "Pixel Studio",
    name: "SaaS Landing Kit",
    category: "ui-kits",
    software: "Figma",
    shortDescription: "22 landing sections for SaaS products.",
    regularPrice: 39,
    tags: ["landing", "saas", "figma"],
    rating: { avg: 4.8, count: 15 },
    totalSales: 72,
    createdAt: "2026-11-10T10:00:00.000Z",
  }),
  makeProduct(14, {
    _id: "675f11aa2b3c4d5e6f7a8c15",
    sellerId: "675f0c1a2b3c4d5e6f7a8b01",
    sellerName: "Rafi Designs",
    name: "Docs Starter Template",
    category: "website-templates",
    software: "MDX",
    shortDescription: "Documentation theme — free starter.",
    regularPrice: 0,
    tags: ["docs", "mdx", "starter"],
    rating: { avg: 4.0, count: 3 },
    totalSales: 5,
    createdAt: "2026-11-20T10:00:00.000Z",
  }),
  makeProduct(15, {
    _id: "675f11aa2b3c4d5e6f7a8c16",
    sellerId: "675f0c1a2b3c4d5e6f7a8b03",
    sellerName: "Type Foundry Co",
    name: "Zenith Wireframe Kit",
    category: "ui-kits",
    software: "Figma",
    shortDescription: "Low-fidelity wireframe library.",
    regularPrice: 25,
    tags: ["wireframe", "figma"],
    rating: { avg: 0, count: 0 },
    totalSales: 0,
    status: "pending",
    createdAt: "2026-11-21T10:00:00.000Z",
  }),
  makeProduct(16, {
    _id: "675f11aa2b3c4d5e6f7a8c17",
    sellerId: "675f0c1a2b3c4d5e6f7a8b02",
    sellerName: "Pixel Studio",
    name: "Retro Banner Pack",
    category: "graphics",
    software: "PNG",
    shortDescription: "30 retro-style social banners.",
    regularPrice: 18,
    tags: ["banners", "retro"],
    rating: { avg: 0, count: 0 },
    totalSales: 0,
    status: "rejected",
    rejectionReason:
      "Thumbnails are too low-resolution — please re-upload at 1200×630.",
    createdAt: "2026-11-09T10:00:00.000Z",
  }),
];

type ReviewSeed = Pick<
  Review,
  "productId" | "buyerName" | "buyerImage" | "rating" | "comment" | "createdAt"
> &
  Partial<Pick<Review, "status" | "removalReason" | "removedAt">>;

function makeReview(index: number, seed: ReviewSeed): Review {
  const product = SEED_PRODUCTS.find((p) => p._id === seed.productId);
  if (!product) throw new Error(`Fixture review references unknown product`);
  return {
    status: "active",
    removalReason: null,
    removedAt: null,
    ...seed,
    _id: `675f30cc2b3c4d5e6f7a8d${String(index + 1).padStart(2, "0")}`,
    productTitle: product.name,
    updatedAt: seed.createdAt,
  };
}

/** 9 active + 1 removed (public endpoints must never surface the removed one). */
export const SEED_REVIEWS: Review[] = [
  makeReview(0, {
    productId: "675f11aa2b3c4d5e6f7a8c01",
    buyerName: "Sara Rahman",
    buyerImage: photo("photo-1438761681033-6461ffad8d80", 96, 96),
    rating: 5,
    comment: "Exactly the dashboard foundation our team needed — clean Figma layers.",
    createdAt: "2026-11-22T09:00:00.000Z",
  }),
  makeReview(1, {
    productId: "675f11aa2b3c4d5e6f7a8c01",
    buyerName: "Jonas Berg",
    buyerImage: null,
    rating: 4,
    comment: "Great value at the discounted price. A few screens could use more variants.",
    createdAt: "2026-11-19T14:30:00.000Z",
  }),
  makeReview(2, {
    productId: "675f11aa2b3c4d5e6f7a8c10",
    buyerName: "Mira Osei",
    buyerImage: photo("photo-1494790108377-be9c29b29330", 96, 96),
    rating: 5,
    comment: "Best UI kit I've bought this year — the dark mode is perfect.",
    createdAt: "2026-11-17T11:15:00.000Z",
  }),
  makeReview(3, {
    productId: "675f11aa2b3c4d5e6f7a8c03",
    buyerName: "Leo Fontaine",
    buyerImage: null,
    rating: 5,
    comment: "Crisp at every size and the SVGs are perfectly named.",
    createdAt: "2026-11-12T08:45:00.000Z",
  }),
  makeReview(4, {
    productId: "675f11aa2b3c4d5e6f7a8c06",
    buyerName: "Sara Rahman",
    buyerImage: photo("photo-1438761681033-6461ffad8d80", 96, 96),
    rating: 4,
    comment: "Lovely gradients, great for quick hero backgrounds.",
    createdAt: "2026-11-08T16:20:00.000Z",
  }),
  makeReview(5, {
    productId: "675f11aa2b3c4d5e6f7a8c14",
    buyerName: "Jonas Berg",
    buyerImage: null,
    rating: 5,
    comment: "Shipped our landing page in a weekend. Sections stack beautifully.",
    createdAt: "2026-11-15T10:05:00.000Z",
  }),
  makeReview(6, {
    productId: "675f11aa2b3c4d5e6f7a8c07",
    buyerName: "Mira Osei",
    buyerImage: photo("photo-1494790108377-be9c29b29330", 96, 96),
    rating: 5,
    comment: "Practical advice, no fluff. Worth every cent.",
    createdAt: "2026-11-10T19:40:00.000Z",
  }),
  makeReview(7, {
    productId: "675f11aa2b3c4d5e6f7a8c13",
    buyerName: "Leo Fontaine",
    buyerImage: null,
    rating: 4,
    comment: "Solid mockups — the PSDs are well organized.",
    createdAt: "2026-11-05T13:10:00.000Z",
  }),
  makeReview(8, {
    productId: "675f11aa2b3c4d5e6f7a8c02",
    buyerName: "Sara Rahman",
    buyerImage: photo("photo-1438761681033-6461ffad8d80", 96, 96),
    rating: 4,
    comment: "Clean markup and easy to adapt to my own content.",
    createdAt: "2026-11-02T07:55:00.000Z",
  }),
  makeReview(9, {
    productId: "675f11aa2b3c4d5e6f7a8c01",
    buyerName: "Spam Account",
    buyerImage: null,
    rating: 1,
    comment: "Removed by moderation — must never appear in public lists.",
    status: "removed",
    removalReason: "Spam / self-promotion.",
    removedAt: "2026-11-21T12:00:00.000Z",
    createdAt: "2026-11-20T12:00:00.000Z",
  }),
];
