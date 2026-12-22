# PixelMart — Frontend Implementation Plan

> Complete implementation plan for the **PixelMart frontend** (`pixelmart-client`).
> Scope: **planning only** — no packages installed, no application code written.
> Companion document: [`docs/ROUTE_MAP.md`](./ROUTE_MAP.md) — every route, guard and
> endpoint mapping in one table.
> Backend reference: `../pixelmart-server/docs/` (`API_CONTRACT.md`, `IMPLEMENTATION_PLAN.md`,
> `DATABASE_SCHEMA.md`, `openapi.yaml`).

---

## 1. What was inspected (ground truth for this plan)

The backend repository was read before this plan was written. Facts that shape every decision
below:

| # | Finding | Consequence for the frontend |
|---|---|---|
| B1 | `pixelmart-server` currently contains **only `docs/`** — the API contract explicitly says *"design contract only — no endpoints are implemented yet."* | Build **against the contract**, behind a thin fetch seam so a mock adapter can be swapped in before the API exists (§5.2). |
| B2 | All Express routes live under `/api` and return one envelope: `{ success, message, data }` / `{ success:false, message, code }`. | One `apiFetch()` wrapper parses it; `code` (not the message) drives UI branching (§13). |
| B3 | **Better Auth runs in this Next.js app** (`/api/auth/*`), with a MongoDB adapter, `admin()` + `jwt()` plugins, Google + email/password. Express is a pure resource server that verifies our JWT via JWKS. | We own auth config, session, token minting and role routing (§7). |
| B4 | Password rule: **≥6 chars, 1 uppercase, 1 lowercase**. Email verification and password reset are **forbidden** (assignment rule). | Client mirrors the rule; do **not** enable `sendVerificationEmail` / `sendResetPassword`. The `verification` collection exists only for OAuth state (approved 8-collection deviation — backend AGENTS §2). |
| B5 | New users are always `role: "buyer"`, `status: "active"` (server-forced). Seller only via admin approval; admin only via script. | Signup UI never offers a role picker (§7.4). |
| B6 | 3 roles, ~78 endpoints, three dashboard families (`/api/users/me/stats`, `/api/seller/*`, `/api/admin/*`). | Three role-specific dashboard sections with their own nav and guards (§8). |
| B7 | Catalog supports `q, category, minPrice, maxPrice, minRating, fileType, software, sort, page, limit` composing into **one** query, returning `pagination { total, page, limit, totalPages }`. | URL search params are the single source of truth for the catalog (§10). |
| B8 | Cart is **client-held** (localStorage) by default; checkout recomputes all money server-side and returns a Stripe URL. | Zustand cart + `POST /api/orders/checkout` + `window.location.href` redirect (§11). |
| B9 | `GET /api/payments/status?sessionId=` returns only `{ recorded }` and is the **only** thing the success page may call (webhook is the source of truth). | Success page polls, never writes (§11.4). |
| B10 | Downloads mint a **≤5-minute presigned URL**; `file.key` is never returned. | Download button → mint → trigger immediately → discard (§12). |
| B11 | AI endpoint returns `{ source: "ai" \| "fallback", products, explanation }`; a provider failure is **HTTP 502 but still carries fallback `data`**; rate-limited 10/5 min/IP. | UI must render fallback products *and* a banner from an error response (§13). |
| B12 | Error codes: `VALIDATION_ERROR, UNAUTHENTICATED, FORBIDDEN, ACCOUNT_BLOCKED, NOT_FOUND, CONFLICT, RATE_LIMITED, INTERNAL_ERROR, AI_UPSTREAM_ERROR, SERVICE_UNAVAILABLE`. | Exhaustive client error map (§13). |
| B13 | Cohort pattern (`mentorlagbe-client`): in-memory JWT cache, `apiGet/apiPost` envelope helpers, server-side `requireRole` in dashboard layouts. | Reuse the proven shape; upgrade it (retry-once on 401, typed errors, React Query). |
| B14 | Next.js 16 bundled docs: async `params`/`searchParams` **required**, `middleware.ts` → **`proxy.ts`**, Turbopack default, `next lint` removed, `images.domains` deprecated → `remotePatterns`. | Written into the stack and structure below (§3, §9). |
| B15 | The contract's role prose is inconsistent: §3.1 says a seller can do "everything buyer can", yet every buyer endpoint (`orders`, `downloads`, `reviews`, `wishlist`) is gated `requireRole('buyer')` — which the cohort implementation shows is an **exact** match. | **Product decision: sellers cannot purchase** (§7.4). The API middleware is already correct; contract §3.1 wording should be fixed on the backend side. |

---

## 2. Goals and non-goals

**Goals**

1. Responsive public storefront: home, catalog with search/filter/sort/pagination, product
   detail, seller store, cart, checkout, payment result pages.
2. Three role-specific dashboards (buyer / seller / admin) with role-aware navigation and
   server-side access control.
3. Secure digital downloads, verified-purchase reviews, wishlist, AI recommendations.
4. Consistent loading, error, empty and not-found states on every route.
5. Framer Motion animation layer that never blocks interaction or ignores reduced-motion.
6. Deployable to Vercel with zero CORS / 404 / 504 surprises.

**Non-goals (explicit)**

- No backend code, no changes to `pixelmart-server`.
- No email verification / password reset UI (forbidden by the assignment).
- No client-side price computation, no client-side role authority, no storing `file.key`.
- No WebSocket/realtime layer (polling is sufficient and mandated by the contract).

---

## 3. Tech stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | **Next.js 16** (App Router, Turbopack default) | Node 20.9+, TS 5.1+. `params`/`searchParams` are Promises — use `PageProps<'/route'>` type helpers (`npx next typegen`). |
| Language | TypeScript (strict) | `tsconfig` strict + `noUncheckedIndexedAccess` recommended. |
| Styling | **Tailwind CSS 4** | CSS-first: `@import "tailwindcss"`, `@theme inline`, `@custom-variant dark`. No `tailwind.config.js`. `@tailwindcss/postcss`. |
| UI kit | **shadcn/ui** (`components.json`) | `npx shadcn@latest init/add`. Cohort runs shadcn v4 on Base UI + `tw-animate-css`. |
| Auth | **Better Auth** + `@better-auth/mongo-adapter` + `mongodb` (server-only) | Plugins: `admin()`, `jwt()`. Client: `better-auth/react` + `adminClient()`, `jwtClient()`. |
| Server state | **TanStack Query v5** | Client-side lists, dashboards, mutations, polling, invalidation (§6.4). |
| Client state | **Zustand** (+ `persist`) | Cart only — one store, localStorage-backed (§6.5). |
| Animations | **Framer Motion** | `MotionConfig reducedMotion="user"` at root (§15). |
| Charts | **recharts** | Admin/seller monthly series, category distribution (cohort precedent). |
| Forms | **react-hook-form + zod** | Seller product form, admin dialogs, profile. Keep hand-rolled validation only for the 2-field auth forms. |
| Toasts | **sonner** | Single `<Toaster />`, all API messages. |
| Theme | **next-themes** | Light/dark with a designed palette (§14). |
| Formatting | **date-fns** | Money/date/size formatters in `lib/format.ts`. |
| Lint | ESLint 9 flat config + `eslint-config-next` | **`next lint` was removed in v16** — scripts call `eslint` directly. |

**Deliberate additions beyond the workspace baseline** (the cohort intentionally ships zero
extra libraries): TanStack Query, Zustand, Framer Motion, react-hook-form/zod, recharts are
required by this brief (animations, three dashboards, cart, complex forms, charts). If the
team later wants parity with `mentorlagbe-client`, the fallback is documented in §6.4.

---

## 4. Repository / folder structure

```
pixelmart-client/
├── .env.example                  # every var, no secrets
├── .env.local                    # gitignored
├── .gitignore
├── components.json               # shadcn/ui config
├── next.config.ts                # images.remotePatterns, turbopack opts
├── postcss.config.mjs            # @tailwindcss/postcss
├── tsconfig.json
├── eslint.config.mjs             # flat config (next lint is gone in v16)
├── package.json                  # dev/build/start/lint scripts
├── README.md                     # name, purpose, live URL, features, packages
├── docs/
│   ├── IMPLEMENTATION_PLAN.md    # this file
│   └── ROUTE_MAP.md              # routes, guards, endpoint matrix
├── public/
│   ├── logo.svg  / og.png  / placeholders/
└── src/
    ├── app/
    │   ├── layout.tsx                     # root: providers, fonts, Toaster, MotionConfig
    │   ├── globals.css                    # Tailwind 4 theme tokens
    │   ├── error.tsx                      # global client error boundary (retry)
    │   ├── not-found.tsx                  # 404 page
    │   ├── robots.ts  sitemap.ts
    │   ├── api/auth/[...all]/route.ts     # Better Auth handler (ONLY Next API route)
    │   ├── dev/verify/page.tsx            # dev-only: error-map gallery + contract smoke
    │   │                                   #  (404s when NODE_ENV=production)
    │   ├── (auth)/
    │   │   ├── layout.tsx                 # centred card shell (signed-in → dashboard root)
    │   │   ├── login/page.tsx
    │   │   └── signup/page.tsx
    │   ├── auth/
    │   │   └── callback/page.tsx          # Google OAuth completion + role routing
    │   │                                   # (outside (auth): that group's signed-in
    │   │                                   #  redirect would skip the JWT warm-up)
    │   ├── (root)/                        # public shell: Navbar + Footer
    │   │   ├── layout.tsx
    │   │   ├── page.tsx                   # home
    │   │   ├── loading.tsx  error.tsx
    │   │   ├── unauthorized/page.tsx      # 403/401 page (wrong role/ownership)
    │   │   ├── products/page.tsx          # catalog: search/filter/sort/paginate
    │   │   ├── products/[id]/page.tsx     # detail (+ loading.tsx)
    │   │   ├── sellers/[id]/page.tsx      # store profile + listings
    │   │   ├── compare/page.tsx           # optional: by-ids (≤3)
    │   │   ├── discover/page.tsx          # AI recommendations
    │   │   ├── wishlist/page.tsx
    │   │   ├── cart/page.tsx
    │   │   ├── checkout/page.tsx
    │   │   ├── checkout/success/page.tsx  # polls /api/payments/status
    │   │   └── checkout/cancel/page.tsx
    │   └── (dashboard)/
    │       ├── layout.tsx                 # requireAuth (server) + shell (role from session)
    │       ├── loading.tsx  error.tsx
    │       └── dashboard/
    │           ├── (buyer)/               # BUYER section (purchase capability)
    │           │   ├── layout.tsx         # ROUTE_MAP §11 role branch: buyer renders;
    │           │   │                       #  seller/admin at exact /dashboard → their
    │           │   │                       #  root, any other buyer path → /unauthorized
    │           │   ├── page.tsx           # overview (RoleGuard: purchase)
    │           │   ├── orders/page.tsx    # buyer pages
    │           │   ├── orders/[id]/page.tsx
    │           │   ├── downloads/page.tsx
    │           │   ├── reviews/page.tsx
    │           │   ├── wishlist/page.tsx
    │           │   └── become-seller/page.tsx
    │           ├── profile/page.tsx       # shared profile (buyer + seller + admin)
    │           ├── seller/                # SELLER (layout enforces role)
    │           │   ├── layout.tsx
    │           │   ├── page.tsx           # overview: stats + charts
    │           │   ├── products/page.tsx
    │           │   ├── products/new/page.tsx
    │           │   ├── products/[id]/edit/page.tsx
    │           │   ├── sales/page.tsx
    │           │   ├── earnings/page.tsx
    │           │   ├── reviews/page.tsx
    │           │   └── profile/page.tsx
    │           └── admin/                 # ADMIN (layout enforces role)
    │               ├── layout.tsx
    │               ├── page.tsx           # overview: stats + charts
    │               ├── users/page.tsx  users/[id]/page.tsx
    │               ├── applications/page.tsx
    │               ├── products/page.tsx  products/[id]/page.tsx
    │               ├── orders/page.tsx    orders/[id]/page.tsx
    │               ├── payments/page.tsx
    │               ├── reviews/page.tsx
    │               └── coupons/page.tsx   # optional feature (profile = shared /dashboard/profile)
    ├── proxy.ts                          # Next 16 replacement for middleware.ts
    ├── lib/
    │   ├── auth.ts                       # Better Auth server config (server-only)
    │   ├── auth-client.ts                # createAuthClient + plugins
    │   ├── session.ts                    # getSession / requireAuth / requireCapability
    │   ├── guards.tsx                    # <RoleGuard> Suspense wrapper (cohort pattern)
    │   ├── jwt-token.ts                  # JWT cache + expiry buffer + clear (cohort pattern)
    │   ├── api.ts                        # apiFetch<T> — envelope, 401 retry, ApiError,
    │   │                                 #  mock seam (NEXT_PUBLIC_USE_MOCKS)
    │   ├── error-map.ts                  # §13.1 code → copy: describeApiError(unknown)
    │   ├── rbac.ts                       # ROLES, capabilities, nav builders
    │   ├── constants.ts                  # categories, fileTypes, sorts, limits (mirror of API)
    │   ├── format.ts                     # money / date / fileSize / plural helpers
    │   ├── upload.ts                     # imgbb public upload + presigned PUT (progress)
    │   ├── download.ts                   # mint URL → trigger → discard
    │   ├── queries/
    │   │   ├── keys.ts                   # query-key factory (single source)
    │   │   ├── products.ts  reviews.ts  sellers.ts
    │   │   ├── orders.ts  downloads.ts  wishlist.ts  users.ts
    │   │   ├── seller.ts  admin.ts  stats.ts  ai.ts
    │   ├── mocks/
    │   │   ├── index.ts                  # mockFetch — contract adapter, real Response
    │   │   ├── routes.ts                 # route table (literals before :params)
    │   │   ├── db.ts                     # in-memory state, JWT-sub identity, projections
    │   │   └── fixtures.ts               # deterministic seed users/products/reviews
    │   └── utils.ts                      # cn()
    ├── store/
    │   └── cart.ts                       # Zustand + persist(localStorage)
    ├── hooks/
    │   ├── use-cart.ts  use-debounce.ts  use-media-query.ts
    │   ├── use-catalog-filters.ts        # URL ⇄ filter state
    │   └── use-upload-progress.ts
    ├── components/
    │   ├── ui/                           # shadcn/ui primitives
    │   ├── providers/
    │   │   ├── theme-provider.tsx  query-provider.tsx  motion-provider.tsx
    │   ├── layout/
    │   │   ├── navbar.tsx  footer.tsx  mobile-nav.tsx  user-menu.tsx  cart-badge.tsx
    │   │   ├── nav-links.ts  nav-cta.tsx  search-bar.tsx  logo.tsx  theme-toggle.tsx
    │   ├── product/
    │   │   ├── product-card.tsx  product-grid.tsx  price.tsx  rating-stars.tsx
    │   │   ├── product-gallery.tsx  tag-list.tsx  file-badges.tsx
    │   ├── home/                     # home sections (server components)
    │   │   ├── hero.tsx  section-heading.tsx  home-section.tsx  product-section.tsx
    │   │   ├── category-chips.tsx  seller-card.tsx  features-section.tsx
    │   ├── catalog/
    │   │   ├── search-bar.tsx  filter-panel.tsx  active-filter-chips.tsx
    │   │   ├── sort-select.tsx  pagination-bar.tsx  catalog-toolbar.tsx
    │   ├── cart/
    │   │   ├── cart-line.tsx  cart-summary.tsx  coupon-field.tsx  add-to-cart-button.tsx
    │   ├── checkout/
    │   │   ├── checkout-form.tsx  payment-status.tsx
    │   ├── reviews/
    │   │   ├── review-list.tsx  review-form.tsx  review-card.tsx
    │   ├── ai/
    │   │   ├── recommendation-form.tsx  recommendation-grid.tsx  source-badge.tsx
    │   ├── download/
    │   │   └── download-button.tsx
    │   ├── dashboard/
    │   │   ├── dashboard-shell.tsx  dashboard-sidebar.tsx  dashboard-header.tsx
    │   │   ├── nav-config.ts           # buyer / seller / admin nav definitions
    │   │   ├── stat-card.tsx  page-header.tsx  chart-card.tsx
    │   │   ├── data-table.tsx  table-skeleton.tsx  status-badge.tsx
    │   │   └── dialogs/                # confirm / reject-reason / role-change dialogs
    │   ├── states/
    │   │   ├── empty-state.tsx  error-state.tsx  not-found-state.tsx
    │   │   ├── skeleton-grid.tsx  skeleton-table.tsx  spinner.tsx
    │   ├── dev/
    │   │   └── verify-panel.tsx          # /dev/verify: §13.1 gallery + smoke checks
    │   └── motion/
    │       ├── fade-up.tsx  stagger.tsx  reveal.tsx   # tiny wrappers, one API
    └── types/
        ├── api.ts                       # Envelope<T>, ApiErrorBody, Pagination
        └── models.ts                    # User, Product, Order, Review, Stats… (mirror §5 of API contract)
```

**Structure rules**

1. Route groups `(auth)`, `(root)`, `(dashboard)` never affect URLs — they exist to attach
   different shells (card / navbar+footer / sidebar).
2. `src/app/api/` contains **only** `auth/[...all]`. Every data call goes browser → Express
   directly (Bearer token), avoiding a double proxy and Vercel body limits.
3. `lib/queries/**` are the only place that knows endpoint paths; components never call
   `fetch` or hardcode URLs.
4. Server-only modules (`lib/auth.ts`, `lib/session.ts`) start with `import "server-only"`.

---

## 5. Application architecture

### 5.1 Rendering strategy

| Surface | Rendering | Why |
|---|---|---|
| Home, catalog, product detail, seller store | **Server Components** + `fetch` (`cache: "no-store"` initially) | SEO, first paint, metadata. Wrapped by `loading.tsx` skeletons so the dynamic data never feels slow. |
| Filter panel, sort, pagination, cart, checkout, AI, all dashboards | **Client Components** + TanStack Query | Interactivity, optimistic updates, polling, shared loading/error states. |
| Dashboards | Client lists inside a **server-guarded layout** | Guard runs on the server (authoritative), tables get instant filtering without full reloads. |

- Data is external (Express), so public pages are dynamic. If SEO/cost later demands it, add
  `revalidate` + `revalidateTag` — not needed for v1 (correctness after moderation changes
  matters more).
- Metadata: `generateMetadata({ params })` (await `params`) on product/seller pages;
  `title.template` in the root layout; `openGraph.images` from the product thumbnail.

### 5.2 API layer (single seam)

```ts
// lib/api.ts — the only module that talks to Express
export type ApiEnvelope<T> = { success: true; message: string; data: T };
export type ApiErrorBody  = { success: false; message: string; code?: ErrorCode; data?: unknown };

export class ApiError extends Error {
  status: number; code?: ErrorCode; data?: unknown; retryAfter?: number;
}

export async function apiFetch<T>(path: string, init?: ApiRequestInit): Promise<T>
```

Behaviour:

1. Prefix `process.env.NEXT_PUBLIC_API_URL`.
2. Attach `Authorization: Bearer <jwt>` from `lib/jwt-token.ts` when available.
3. `Accept/Content-Type: application/json`, `cache: "no-store"` by default.
4. Network failure → `ApiError(0, "NETWORK_ERROR", "Cannot reach the PixelMart API.")`.
5. Parse the envelope. Non-2xx or `success === false` → throw `ApiError` carrying
   `status`, `code`, `message`, and `data` (the AI 502 fallback lives here).
6. **401 handling**: clear the cached token, refetch `GET /api/auth/token` once, retry the
   request **once**; a second 401 → throw (caller redirects to login).
7. `Retry-After` header on 429 is captured into `ApiError.retryAfter`.

Convenience wrappers: `apiGet`, `apiPost`, `apiPatch`, `apiDelete` (cohort names preserved).

**Mock adapter (implemented, Phase 2):** when `NEXT_PUBLIC_USE_MOCKS=1`, `request()`
dynamically imports `lib/mocks/**` instead of calling `fetch`. The adapter answers with
**real `Response`s**, so envelope/error parsing below stays single-path — call sites cannot
tell mock from Express, and turning mocks off is the only change needed when the backend
exists. Mock identity comes only from the Better Auth JWT `sub` (fixture users match by id;
real signups synthesize a buyer profile — signup always forces `buyer`, §7.1). Any mock URL
may carry `__mockError=<code|status>` to force a §4.3 error (429 includes `Retry-After`;
`NETWORK_ERROR` throws since a Response can't carry status 0) — used by the dev harness.
Phase 2 covers public catalog + identity endpoints (§6.3, §6.7–6.9, featured reviews);
seller/admin/AI/orders sections land with their phases. `apiServer` (§5.3) uses the same seam.

### 5.3 Server-side read helpers (Server Components)

```ts
// lib/api-server.ts — same envelope parsing, no JWT (public routes), server fetch
export async function apiServer<T>(path: string, opts?: { revalidate?: number }): Promise<T>
export async function apiServerAuth<T>(path: string): Promise<T>   // mints JWT server-side
```

Used by public pages. `notFound()` is thrown when the API answers `404 NOT_FOUND` — this is
how a non-approved product becomes a real 404 page. With `NEXT_PUBLIC_USE_MOCKS=1` the
helper serves from the same `lib/mocks/**` adapter as `apiFetch` (plan §5.2), so SSR pages
work while Express is design-only.

---

## 6. State management

| Concern | Tool | Location | Lifetime |
|---|---|---|---|
| Public page data (SSR) | `fetch` in Server Components | `app/(root)/**` | per request |
| Client server-state (lists, dashboards, AI, polling, mutations) | **TanStack Query** | `lib/queries/**` | memory (staleTime 60s) |
| Auth session | Better Auth `useSession()` / `auth.api.getSession()` | `auth-client.ts`, `session.ts` | cookie (7d) + cookie cache |
| API JWT | in-memory module cache (never localStorage) | `lib/jwt-token.ts` | until `exp − 30s` |
| **Cart** | **Zustand + persist(localStorage)** | `store/cart.ts` | localStorage |
| Catalog filters/sort/page | **URL search params** | `use-catalog-filters` | URL (shareable, back/forward works) |
| UI transient (dialogs, mobile nav, filter sheet) | Component state / shadcn | — | mount |

### 6.4 TanStack Query conventions

- `QueryClient` with `staleTime: 60_000`, `gcTime: 5 * 60_000`,
  `retry: (n, err) => n < 2 && !isClientFault(err)` where client faults are
  `400/401/403/404/409/429` (never retry those).
- `refetchOnWindowFocus: false` for tables; `true` for the payment poller only.
- **Key factory** (`lib/queries/keys.ts`) — never inline arrays:
  `products.list(params)`, `product.detail(id)`, `product.reviews(id, params)`,
  `orders.list(params)`, `order.detail(id)`, `seller.stats`, `admin.users(params)`,
  `ai.recommendations(query, limit)`, …
- **Invalidation map** (after each mutation):

  | Action | Invalidate |
  |---|---|
  | Checkout success | `orders.*`, `stats.buyer`, `seller.stats`, `admin.stats` |
  | Review create/update/delete | `product.reviews(id)`, `product.detail(id)`, `reviews.me` |
  | Seller product create/edit/delete | `seller.products.*`, `product.detail(id)` (if approved) |
  | Admin approve/reject product | `admin.products.*`, `product.detail(id)`, `products.list` |
  | Admin approve application | session refetch + `admin.applications`, `admin.users` |
  | Profile / store save | `users.me` + Better Auth session refetch (`disableCookieCache`) |
  | Wishlist toggle | `wishlist`, `users.me` |

**Fallback (if the team rejects extra deps):** plain `fetch` + a `useApi()` hook per page,
exactly like `mentorlagbe-client/src/lib/api.ts`. Everything else in this plan (guards, cart,
URL filters, error map) is unaffected — only the query/invalidation layer changes.

### 6.5 Cart (Zustand)

```ts
type CartItem = { productId: string; quantity: number };   // matches API §5.7 exactly
// store: items, addItem, removeItem, setQuantity, clear, clearPurchased(ids)
// persist: { name: "pixelmart-cart", version: 1 }
```

Rules enforced client-side (the server re-validates everything anyway):

- Dedupe by `productId`; `quantity` clamped **1–5**; **max 20** items (API limits).
- Cart stores **ids + quantity only** — never prices or titles (server recomputes).
- `storage` event listener keeps multiple tabs in sync.
- Badge count animates on change (Framer Motion `layoutId`, §15).
- Cart survives sign-out; cleared only after a successful payment.

---

## 7. Authentication flow (Better Auth + JWT)

### 7.1 Configuration (`src/lib/auth.ts`, server-only)

```ts
betterAuth({
  database: mongodbAdapter(db, { client }),
  user: { additionalFields: {
      status:  { type: "string", required: false, defaultValue: "active", input: false },
      phone:   { type: "string", required: false, input: false },
      bio:     { type: "string", required: false, input: false },
      storeName: { type: "string", required: false, input: false },
      storeDescription: { type: "string", required: false, input: false },
  }},
  emailAndPassword: { enabled: true, minPasswordLength: 6, password: { hash: enforcePasswordComplexity } },
  socialProviders: { google: { clientId, clientSecret } },
  plugins: [admin(), jwt()],                     // admin() owns `role`; jwt() issues /token + /jwks
  session: { cookieCache: { enabled: true, strategy: "jwt", maxAge: 7*24*60*60 } },
  databaseHooks: { user: { create: { before: async (u) =>
      ({ data: { ...u, emailVerified: false, role: "buyer", status: "active" } }) } } },
})
```

> **Password rule (§7.1):** better-auth 1.7 has no complexity options — only
> `minPasswordLength`/`maxPasswordLength`. The uppercase/lowercase requirement is
> therefore enforced inside a custom `password.hash`: it runs on **every** password
> set (sign-up, change, reset) before the user is stored and throws
> `APIError("BAD_REQUEST", { code: "WEAK_PASSWORD", … })` so the client shows the
> exact message. It delegates to `hashPassword()` so the default sign-in
> `verifyPassword` stays compatible. `minPasswordLength: 6` gives the length half.

Decisions:

- **`role` comes from the `admin()` plugin** (server-managed, `input: false`) — clients can
  never send it. **`status` is declared with `input: false`** so a signup payload cannot set it.
- **Embedded subdocuments (`sellerApplication`, `wishlist`, `platform`) are NOT declared as
  additional fields.** They are read from their own Express endpoints
  (`GET /api/seller-applications/me`, `GET /api/users/me/wishlist`) — one source of truth,
  and no risk of Better Auth stripping or double-writing them.
- **Never enable** email verification or password reset — the assignment forbids them.
  (`verification` itself exists for OAuth state only; 8 collections total is the
  approved deviation, backend AGENTS §2.)
- `databaseHooks` is the privilege-escalation backstop: any client-supplied `role`/`status`
  is discarded on create.

### 7.2 Token lifecycle (client)

```
sign-in / sign-up  ──► session cookie (better-auth.session_token)
        │
GET /api/auth/token ──► { token }  ──► lib/jwt-token.ts caches { value, exp }
        │                                   • decodes exp, refreshes 30s before expiry
        │                                   • single in-flight request (dedupe)
        │                                   • clearJwtToken() on sign-out / auth state change
        ▼
Express  Authorization: Bearer <jwt>  ──► JWKS verify (EdDSA) + DB freshness
```

`401` from Express ⇒ clear + refetch + retry once (handled inside `apiFetch`).
`403 ACCOUNT_BLOCKED` ⇒ global blocked dialog → `signOut()` → `/login` (§13).

### 7.3 Session & guards (server)

```ts
// lib/session.ts
getSession()            // auth.api.getSession({ headers, query: { disableCookieCache: true } })
requireAuth(next?)      // no session → redirect(`/login?next=${encodeURIComponent(pathname)}`)
requireCapability(cap)  // session missing the capability → redirect("/unauthorized")
```

- Guards read the session with **`disableCookieCache: true`** so a role change or block is
  visible immediately (cohort pattern).
- `<RoleGuard capability>` (`lib/guards.tsx`) wraps children in `Suspense` with a
  "Checking access…" fallback — the cohort's proven component.
- **`proxy.ts`** (Next 16's `middleware`) only does the cheap win: matcher on
  `/dashboard/:path*`, `/checkout/:path*`, `/wishlist` → if the session cookie is absent,
  redirect to `/login?next=…`. It never decides roles (no DB in proxy); layouts remain
  authoritative.

### 7.4 Role → capability → navigation

Roles are **not** used directly in components; capabilities are (`lib/rbac.ts`).

**Resolved permission model (product decision):**

| Capability | buyer | seller | admin |
|---|:---:|:---:|:---:|
| `browse` — view the public catalog, search/filter, product & seller pages, AI discover | ✅ | ✅ | ✅ |
| `purchase` — cart, checkout, downloads, my-reviews, wishlist, buyer dashboard | ✅ | ❌ | ❌ |
| `sell` — access seller dashboard, **publish products**, **manage own products**, view earnings, view/manage own sales orders, store profile | ❌ | ✅ | ❌ |
| `moderate` — admin dashboard (users, applications, product approval, orders, payments, reviews) | ❌ | ❌ | ✅ |

**Sellers cannot purchase.** Consequences enforced in the UI and mirrored by the API's
exact-match role gates (`requireRole('buyer')`):

- Seller session ⇒ no cart badge, no wishlist, no Buy/Add-to-cart CTA, no download buttons,
  no review forms; `/cart`, `/checkout`, `/wishlist` and the buyer dashboard sections answer
  `/unauthorized`.
- Product purchase CTAs render as a hint for sellers: *"Seller accounts can't purchase —
  sign in with a buyer account."* (guests and buyers get the normal CTA).
- Buyers never see seller/admin sections; a buyer with a pending application sees only
  "Become a Seller".

> **Contract note for the backend:** `API_CONTRACT.md` §3.1 currently says a seller can do
> "everything buyer can". That prose conflicts with the exact-match `requireRole('buyer')`
> gates the API already implements — and with this decision. The middleware behaviour is
> correct as-is; only the §3.1 wording needs updating.

```ts
getNavSections(role): NavSection[]   // one function feeds sidebar + navbar + redirects
```

- `/dashboard` → buyer overview for `buyer`, redirect to `/dashboard/seller` for `seller`,
  redirect to `/dashboard/admin` for `admin`.
- **Seller nav is the seller section only** — Overview, Products (+New), Sales/Orders,
  Earnings, Reviews (read-only), Store Profile, shared Profile. No buyer sections.
- **After admin approves a seller application**, the Better Auth cookie still carries the old
  role → the application page calls `authClient.getSession({ query: { disableCookieCache: true } })`
  before navigating, so the sidebar updates without re-login. Same after an admin role change.
  Note the role flip **drops purchase access** — the UI must react by removing cart/checkout
  affordances on the next render.

### 7.5 Signup / signin / Google

- `signup`: `authClient.signUp.email({ name, email, password })` — **no role field**; client
  mirrors the password rule with inline messages; on success → toast → `/dashboard`.
- `login`: `signIn.email` → optional JWT warm-up → `router.replace(next ?? "/dashboard")`.
- Google: `signIn.social({ provider: "google", callbackURL: "/auth/callback" })` →
  `auth/callback/page.tsx` (outside `(auth)` — that group's signed-in redirect would
  skip this step) fetches the JWT, toasts, then routes by capability.
- Sign-out: `clearJwtToken()` → `authClient.signOut()` → `router.push("/")` (cart kept).

---

## 8. Dashboard shell & access control

```
(dashboard)/layout.tsx          requireAuth()  →  <DashboardShell> (sidebar + header)
    ├── dashboard/**            purchase guard (BUYER ONLY)  → nav: Overview, Purchases,
    │                                                       Downloads, Reviews, Wishlist,
    │                                                       Become a Seller, Profile
    ├── dashboard/seller/**     sell guard                   → nav: Overview, Products (+New),
    │                                                       Sales/Orders, Earnings,
    │                                                       Reviews (read-only), Store Profile
    └── dashboard/admin/**      moderate guard               → nav: Overview, Users, Applications,
                                                              Products, Orders, Payments,
                                                              Reviews, Coupons (+ shared Profile)
```

`/dashboard/profile` is session-guarded only and shared by all three roles; the seller's
separate `/dashboard/seller/profile` exists because it writes store fields.

**Permission → route mapping (from the approved model):**

| Permission | Routes |
|---|---|
| Browse products | `/`, `/products`, `/products/[id]`, `/sellers/[id]`, `/discover`, `/compare` (public, all roles) |
| Publish products | `/dashboard/seller/products/new` |
| Manage own products | `/dashboard/seller/products`, `/dashboard/seller/products/[id]/edit` |
| View seller earnings | `/dashboard/seller/earnings` |
| Manage seller orders | `/dashboard/seller/sales` — **read-only**: the contract exposes only `GET /api/seller/sales` (filter by date/page). No seller-side order mutation endpoint exists (order status is webhook-only by design), so "manage" = view, search and date-range their sales. |
| Access seller dashboard | `/dashboard/seller/**` (guard: `sell`) |

- **Responsive**: shadcn `Sidebar` on ≥1024px, `Sheet` drawer below; header keeps the page
  title, global search, theme toggle, user menu (role badge + sign out).
- Every table shares `DataTable` (shadcn `Table`) + `PaginationBar` + `TableSkeleton` +
  `EmptyState` — one implementation, consistent states.
- Destructive/moderation actions go through dialogs that **require a `reason`** where the API
  requires one (product reject, review removal, application reject) and surface `409 CONFLICT`
  messages verbatim (last-admin guard, duplicate review, already-decided).
- **No client can bypass anything**: guards are UX; Express re-checks role + ownership on
  every request (B6). The UI never renders a control the role cannot use.

---

## 9. Route architecture

Full table in [`docs/ROUTE_MAP.md`](./ROUTE_MAP.md). Summary:

| Group | Prefix | Shell | Guard |
|---|---|---|---|
| `(auth)` | `/login`, `/signup` | centred card | redirect signed-in users to their dashboard root |
| `auth/` | `/auth/callback` | full-screen spinner | OAuth completion: read session → warm JWT → route by role |
| `(root)` | `/`, `/products`, `/products/[id]`, `/sellers/[id]`, `/compare`, `/discover`, `/wishlist`, `/cart`, `/checkout`, `/checkout/success`, `/checkout/cancel` | navbar + footer | public; `/cart` viewable by guests & buyers (blocked for seller/admin); `/checkout` + `/wishlist` require the **purchase** capability (buyer only) |
| `(dashboard)` | `/dashboard…` | sidebar + header | server-side capability guards |

Next.js 16 specifics baked in: async `params`/`searchParams`, `PageProps<'/…'>` typegen,
`proxy.ts` (not `middleware.ts`), `notFound()` for API 404s, `error.tsx` per segment,
`loading.tsx` per data-heavy segment.

---

## 10. Product search, filtering, sorting, pagination

**Principle: the URL is the state.** `/products?…` is shareable, survives reload, and drives
server rendering.

### 10.1 Param contract (mirrors API §6.8)

| Param | Values | Default (omitted when default) |
|---|---|---|
| `q` | 2–100 chars | — |
| `category` | 11 enums from `GET /api/categories` | — |
| `minPrice`, `maxPrice` | ≥ 0 numbers | — |
| `minRating` | 1–5 | — |
| `fileType` | 12 enums | — |
| `software` | exact string | — |
| `sort` | `price_asc \| price_desc \| newest \| best_selling \| rating` | `newest` |
| `page` | ≥ 1 | `1` |
| `limit` | fixed **12** (UI does not expose it) | 12 |

### 10.2 Implementation

1. **Server page** `products/page.tsx`: `const { searchParams } = await props` → build the
   query string → `apiServer("/api/products?…")` → render `ProductGrid` + `PaginationBar`.
   API 400 (bad enum) → render `ErrorState`; `total === 0` → `EmptyState` with
   "Clear filters" CTA.
2. **`use-catalog-filters`** (client): local state for inputs, `useDebounce(300ms)` on `q`,
   `router.replace(pathname + "?" + params, { scroll: false })`; **any filter change resets
   `page=1`**; `sort`/`page` change without debounce.
3. **`FilterPanel`**: desktop = sticky sidebar; mobile = `Sheet` triggered by a "Filters"
   button with an active-count badge. Facets: category (from API), price range (two inputs or
   slider), star rating, fileType, software text.
4. **`ActiveFilterChips`**: removable chips for every active param + "Clear all".
5. **`PaginationBar`**: Prev / page numbers / Next, disabled at bounds, reads `totalPages`
   and `total` from the API (`total` already reflects filters — B7).
6. **`loading.tsx`** in the segment renders `SkeletonGrid` (same card geometry as the real
   grid so there is no layout shift).
7. The home hero search navigates to `/products?q=…`; the toolbar edits that same param
   in place (debounced, min 2 chars). Search lives only in the hero — the navbar carries
   navigation and account actions.

---

## 11. Cart, checkout and payment result

### 11.1 Add to cart
`ProductCard` / detail → `cart.addItem(productId)` → sonner toast + badge animation.

- **Guests** keep their cart (localStorage) and are sent to `/login?next=/checkout` at payment.
- **Buyers** see the normal cart badge and CTAs.
- **Sellers (and admins)** never see cart/wishlist CTAs — purchase capability is buyer-only
  (§7.4). The badge is hidden, and `/cart` / `/checkout` / `/wishlist` guard with
  `requireCapability("purchase")` → `/unauthorized`. On a product page the CTA renders the
  hint *"Seller accounts can't purchase — sign in with a buyer account."*
- The cart store itself is role-agnostic; only the affordances and route guards change, so a
  user who becomes a seller keeps (but can no longer reach) their local cart.

### 11.2 `/cart`
- Hydrate lines with **`GET /api/products/by-ids`** — but it accepts **≤3 ids**, so the
  loader chunks the cart into groups of 3 and fetches them in parallel
  (`Promise.all(chunks)`), keyed `products.byIds(chunk)`.
- Products the API omits (deleted / unapproved) render as an "unavailable" row with a Remove
  button — `by-ids` silently drops unknown ids by design.
- `CartSummary`: subtotal, discount, total (display only — **server is authoritative**),
  optional coupon field (validates at checkout), "Proceed to checkout".
- Empty cart → `EmptyState` with "Browse products".

### 11.3 `/checkout`
1. `requireCapability("purchase")` (proxy + layout) — no session → `?next=/checkout`; a
   seller/admin session → `/unauthorized`.
2. Review lines (read-only) → "Pay with card" → `POST /api/orders/checkout`
   `{ items: [{ productId, quantity }], couponCode? }`.
3. Success → persist `{ orderNo, sessionId }` to `sessionStorage` →
   `window.location.href = data.checkout.url` (Stripe hosted page — no stripe.js needed).
4. Errors: `400 VALIDATION_ERROR` (empty/unknown/unapproved product) → toast + return to cart;
   `429 RATE_LIMITED` → countdown toast; `503` → retry card.

### 11.4 `/checkout/success` (payment result)
- Reads `session_id` **or** `sessionId` from the query (Stripe appends `session_id`; the
  backend's chosen param name is unconfirmed — see Q2, accept both).
- Polls **`GET /api/payments/status?sessionId=`** every 2.5s, max ~30s, exponential backoff
  on errors. Read-only: this page never writes anything (B9).
- `recorded: true` → clear the purchased items from the cart, show success, CTA
  "View my purchases" (`/dashboard/orders`) + "Keep browsing".
- Timeout → amber "Payment is still processing" state with a manual "Check again" button and
  a link to purchases (webhook lag must never look like failure).
- No `session_id` at all → `ErrorState` with "Go to my purchases".

### 11.5 `/checkout/cancel`
Order stays `pending`. Explains nothing was charged, "Return to cart" + "Keep browsing".

---

## 12. Secure digital downloads

`components/download/download-button.tsx` + `lib/download.ts`:

1. Click → `GET /api/downloads/{productId}` (authenticated).
2. Response `{ url, expiresAt, fileName, fileSize }` → immediately trigger the browser
   download (`a[download]` click or `location.assign`) — **the URL is never stored, logged,
   put in state, or put in the DOM as a visible link**.
3. Show `fileSize`/`fileName` and a "link valid for 5 minutes" hint; re-mint on every click.
4. Error handling: `401` → login; `403 FORBIDDEN` → "You haven't purchased this product yet"
   (CTA to product page); `404` → file removed; `503` → retry.
5. `/dashboard/downloads` builds the library from paid orders
   (`GET /api/orders?status=paid`) joined with `GET /api/users/me/stats`
   (`recentDownloads` for "last accessed"). Counts increment server-side; the list
   invalidates after a download.
6. No download UI is rendered for non-purchasers (capability check) — and the server still
   enforces entitlement on every request (B10).

---

## 13. Error handling, states and edge cases

### 13.1 Exhaustive error map (drives every UI decision)

| HTTP | `code` | UI behaviour |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Inline field errors (forms) or toast with the message |
| 401 | `UNAUTHENTICATED` | Clear JWT → refetch → retry once (inside `apiFetch`); still failing → `/login?next=…` |
| 403 | `FORBIDDEN` | `/unauthorized` page (or inline "you don't have access" for in-page actions) |
| 403 | `ACCOUNT_BLOCKED` | Global blocked dialog → `signOut()` → `/login` with explanation |
| 404 | `NOT_FOUND` | `notFound()` in Server Components → `not-found.tsx`; inline empty in lists |
| 409 | `CONFLICT` | Toast the message verbatim (duplicate review, pending application, last-admin) |
| 429 | `RATE_LIMITED` | Countdown from `Retry-After` (AI, checkout); disable the CTA until 0 |
| 500 | `INTERNAL_ERROR` | Segment `error.tsx` with Retry |
| 502 | `AI_UPSTREAM_ERROR` | **Render `data.products` anyway** + amber banner with `data.source === "fallback"` |
| 503 | `SERVICE_UNAVAILABLE` | Retry card: "API unreachable / auth infrastructure down" |
| 0 | `NETWORK_ERROR` | Offline banner + Retry |

### 13.2 The four mandated states (on every route)

| State | Mechanism |
|---|---|
| **Loading** | Segment `loading.tsx` + route-matched skeletons (`SkeletonGrid`, `SkeletonTable`, `SkeletonDetail`); TanStack Query `isPending` for client lists; buttons show `Loader2` spinners and stay disabled while pending. |
| **Error** | Segment `error.tsx` (server throw) and `ErrorState` (client query error) with message + Retry + Back to Home. Global `error.tsx` catches render failures. |
| **Empty** | `EmptyState` (icon, title, description, primary CTA) for: no products, no filters match, empty cart, no orders, no downloads, no reviews, no applications, empty tables. |
| **Not found** | `notFound()` → themed `not-found.tsx` (404) with search + home links; `/unauthorized` for capability failures. |

### 13.3 Edge cases to handle explicitly

- Session role changed by an admin while logged in → refetch session with cookie cache
  bypassed; nav re-renders from the new role. A **buyer → seller** promotion also *removes*
  purchase affordances (cart, checkout, downloads, reviews) on that same render.
- Seller (or admin) hits a buyer-only route or CTA (`/cart`, `/checkout`, `/wishlist`,
  download, review form) → `/unauthorized` / hidden CTA with the "can't purchase" hint —
  never a broken page and never a raw `403` from a half-rendered screen.
- Blocked account mid-session → first API call returns `ACCOUNT_BLOCKED` → dialog + sign out.
- Product moderated (approved → rejected) between list and detail → detail 404s gracefully.
- Stripe webhook slower than the poller → "processing" state, never a failure.
- Duplicate `POST /checkout` (double click) → disable button while pending; server also
  creates a new session per call, so the guard is UX-only.
- `fullDescription` is **Markdown** (confirmed) → render through the sanitized markdown
  pipeline; never raw `dangerouslySetInnerHTML` (§13.4).
- Rate-limited AI (10/5min/IP) → visible countdown, not a silent failure.

### 13.4 Security posture

- Identity/role only from the verified JWT + server session; no role in any request body.
- JWT held **in memory only** (never localStorage/sessionStorage) — XSS cannot exfiltrate a
  long-lived credential; cookies are httpOnly via Better Auth.
- No secrets in the bundle: only `NEXT_PUBLIC_*` ships; `DB_URI`, `BETTER_AUTH_SECRET`,
  Google secret stay server-side.
- Cart prices are display-only; the server recomputes (B8).
- Download URLs are ephemeral and never persisted (B10).
- `next/image` with an explicit `images.remotePatterns` allowlist (no `domains`, deprecated
  in v16) — thumbnails/previews on the image host, storage endpoint for previews.
- Sanitize rendered product descriptions — `fullDescription` is Markdown: parse with a
  sanitizing markdown pipeline (allowlisted tags/attributes only); never raw
  `dangerouslySetInnerHTML`.
- Forms: zod schemas mirror API limits (name 3–120, descriptions, price 0–9999,
  discount < regular, tags ≤10) so bad payloads never leave the browser.

---

## 14. Design system, theming and responsiveness

> 🎨 **Full visual spec: [`docs/DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md)** — brand identity
> ("Ink & Ember"), complete token palette, typography/spacing scales, and per-component
> guidelines for buttons, cards, forms, tables, badges, navigation and all three dashboards.
> This section covers only the technical wiring.

- Tailwind 4 CSS-first tokens in `globals.css`: `--background`, `--card`, `--foreground`,
  `--muted`, `--border`, `--primary`, `--accent`, `--destructive`, `--ring`, radius vars —
  wired to shadcn's `:root` / `.dark` variables; `@custom-variant dark (&:is(.dark *))`.
- A **premium palette** (deep ink background, one confident accent, generous whitespace,
  `border-primary/10` card treatment) — no rainbow gradients.
- Breakpoints: mobile-first. `sm` cards 1-up, `md` 2-up, `lg` 3-up, `xl` 4-up; filter sidebar
  ≥ `lg`; dashboard sidebar ≥ `lg` else `Sheet`; tables switch to card rows < `md`.
- Typography scale + `font-display` for headings; `next/font/local` or `next/font/google`
  with `display: swap`.
- Focus rings, `aria-label` on icon buttons, keyboard-operable dialogs/sheets, AA contrast,
  `sr-only` skip link.

---

## 15. Animation system (Framer Motion)

```tsx
// providers/motion-provider.tsx
<MotionConfig reducedMotion="user" transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}>
  {children}
</MotionConfig>
```

| Use | Technique | Where |
|---|---|---|
| Section reveal on scroll | `motion.div` + `whileInView` (`viewport: { once: true, margin: "-80px" }`) | home sections, feature blocks |
| Card grids | `staggerChildren` via the `motion/` wrappers (`FadeUp`, `Stagger`) | product grids, dashboards |
| Route transitions | subtle fade + 8px rise on segment mount; no page overlay | `(root)` pages |
| Cart badge / count | `layoutId` + `AnimatePresence` number swap | navbar |
| Drawers/dialogs | `AnimatePresence` for mount/unmount; shadcn primitives keep their own motion | cart drawer, filter sheet, modals |
| Payment result | check-mark path draw + success tint | `/checkout/success` |
| Loading | CSS shimmer on skeletons only (never JS-driven) | all skeletons |

Guardrails:

1. `reducedMotion="user"` globally + `useReducedMotion()` for the few imperative cases.
2. **Animate only `opacity` and `transform`** (compositor-only); never animate width/height
   or large shadows in lists.
3. Motion never gates content — data renders immediately, animation is decoration on top.
4. Budget: ≤150ms for hover/tap feedback, ≤500ms for entrances; stagger ≤ 60ms per item,
   capped at the first 12 cards on mobile.

---

## 16. Environment variables

### 16.1 `pixelmart-client` (this repo)

| Variable | Scope | Used by | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | public | `lib/api.ts`, `lib/api-server.ts` | Express base URL (e.g. `http://localhost:5000` / prod API domain) |
| `NEXT_PUBLIC_SITE_URL` | public | metadata, sitemap, OAuth callback URL | Canonical frontend origin |
| `NEXT_PUBLIC_IMGBB_API_KEY` | public | `lib/upload.ts` | Public image uploads (thumbnail, preview images, avatars) — cohort pattern |
| `NEXT_PUBLIC_USE_MOCKS` | public | `lib/api.ts` | `1` = contract mock adapter while the backend is unimplemented (B1) |
| `BETTER_AUTH_SECRET` | **server** | `lib/auth.ts` | Better Auth signing secret (same value the backend uses for the HS256 fallback) |
| `BETTER_AUTH_URL` | **server** | `lib/auth.ts` | Public origin of this app — Better Auth mounts `/api/auth/*` here and serves `/jwks` |
| `DB_URI` | **server** | `lib/auth.ts` | MongoDB Atlas connection string (same cluster/db as Express) |
| `DB_NAME` | **server** | `lib/auth.ts` | `pixelmart` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | **server** | `lib/auth.ts` | Google social sign-in |

Not needed: `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (Stripe hosts checkout), any Stripe secret
(backend owns payments), any AI key (backend only).

### 16.2 Backend coordination (`pixelmart-server`, for reference)

`CLIENT_URL` must equal this app's origin (exact CORS match), `BETTER_AUTH_URL` must equal
this app's origin (JWKS), plus `DB_URI`, `STRIPE_*`, `AI_*`, `STORAGE_*`, `ADMIN_EMAIL`.

---

## 17. Vercel deployment runbook

1. **Two Vercel projects**: `pixelmart-client` (this repo, root = repo root, Next.js preset —
   no `vercel.json` needed) and `pixelmart-server` (Express, its own `vercel.json`).
2. **Client env vars** (§16.1) set per environment: Preview and Production each get their own
   `NEXT_PUBLIC_API_URL` and `BETTER_AUTH_URL`.
3. **Backend env**: `CLIENT_URL` = client origin, `BETTER_AUTH_URL` = client origin
   (JWKS), per environment. CORS is a single exact origin — preview deployments of the client
   need their own `CLIENT_URL` entry or a shared preview API domain (Q5).
4. **Google OAuth**: add `https://<client-domain>/api/auth/callback/google` to authorized
   redirect URIs (one per environment).
5. **Stripe** (backend): webhook `https://<api-domain>/api/webhooks/stripe`; confirm the
   success/cancel return URLs point at `/checkout/success` and `/checkout/cancel` (Q2).
6. Deploy order: backend first (health check `GET /api/health` → `{ status: "OK" }`), then
   client.
7. **Smoke test from a fresh browser**: no CORS errors, no 404/500, reload on a private route
   keeps the session (JWT refetch works), signup → login → browse → cart → Stripe test
   payment → webhook → success page → download works end-to-end.
8. README: name, purpose, live URL, features, packages (submission requirement).
9. Images: `images.remotePatterns` covers the thumbnail host and the storage endpoint; verify
   `/_next/image` returns 200 for a product thumbnail in production.

---

## 18. Implementation phases

Each phase ends green (build passes, route reachable, states verified) and maps to commits.

| Phase | Deliverables | Acceptance |
|---|---|---|
| **0. Scaffold** | Next 16 + TS + Tailwind 4 + shadcn init, root layout, providers, `.env.example`, ESLint flat config, docs | `npm run dev` boots; `npm run build` passes |
| **1. Auth core** | `auth.ts`, `auth-client.ts`, `auth/[...all]`, `jwt-token.ts`, `session.ts`, `guards.tsx`, `proxy.ts`, login/signup/callback, `unauthorized.tsx` | signup forces `buyer`; password rule enforced; JWT minted and cached; guard redirects work; Google round-trip |
| **2. API + state** | `api.ts` (envelope, 401 retry, `ApiError`), query provider + keys, `types/`, mock adapter | every error code renders its mapped UI |
| **3. Public shell + home** | navbar (role-aware, cart badge), footer, home sections, skeletons, motion wrappers | responsive at 360/768/1280; reduced-motion respected |
| **4. Catalog** | `/products` with search/filter/sort/pagination, chips, empty state, `/products/[id]` detail + gallery + reviews + related | all params compose; `total` reflects filters; 404 for unapproved |
| **5. Cart + checkout** | Zustand cart, cart page (by-ids chunking), checkout, Stripe redirect, success poller, cancel | end-to-end test payment completes; cart clears only after `recorded` |
| **6. Buyer features** | downloads, wishlist, reviews CRUD, become-seller application | 403/409 paths behave per §13; seller session sees none of them |
| **7. Buyer dashboard** | overview stats, purchases list/detail, downloads, my reviews, profile | real aggregated numbers; pagination; all four states |
| **8. Seller dashboard** | overview + charts, product CRUD with presigned upload + progress, sales/earnings tables, read-only reviews, store profile | new product lands `pending`; edit resets status; upload fails cleanly |
| **9. Admin dashboard** | overview + charts, users, applications, product moderation, orders, payments, reviews, coupons | reason-required dialogs; last-admin 409 surfaced; no "mark paid" control anywhere |
| **10. AI** | `/discover` form, skeletons, source badge, explanation, fallback banner, 429 countdown | success, fallback (502) and rate-limit paths all render |
| **11. Polish + deploy** | a11y pass, animation tuning, metadata/sitemap/robots, README, Vercel env, smoke test | §19 checklist fully green on the live URL |

---

## 19. Acceptance checklist

**Functional**

- [ ] Signup/login (email + Google) → role `buyer`; no role picker exists in the UI.
- [ ] Buyer → Become a Seller → pending → admin approves → seller nav appears without re-login
      **and all purchase affordances disappear** (no cart badge, `/cart` & `/checkout` →
      `/unauthorized`).
- [ ] **Sellers cannot purchase**: no Buy/Add-to-cart/wishlist/review controls render for a
      seller session; direct URL access to buyer routes is refused; the API's exact-match
      `requireRole('buyer')` rejects the call too.
- [ ] Seller permissions exactly as approved: publish products, manage own products, view
      earnings, view own sales orders, access the seller dashboard — nothing more.
- [ ] Catalog: `q` + category + price + rating + fileType + all 5 sorts + pagination combined;
      only approved products; correct `total`; empty state when nothing matches.
- [ ] Cart: qty clamps (1–5), max 20, cross-tab sync, unavailable items flagged.
- [ ] Checkout: server-computed totals; tampering with the client payload changes nothing;
      Stripe test payment → webhook → success page shows success → cart cleared.
- [ ] Success page tolerates webhook lag (processing state + manual recheck).
- [ ] Download: purchaser gets a working ≤5-min URL; non-purchaser sees a purchase CTA;
      the URL never appears in storage/DOM/state.
- [ ] Reviews: verified purchase only, one per product, no self-review, edit/delete own,
      409 handled, admin removal requires a reason.
- [ ] Seller: create → `pending`; reject reason visible; important edit resets to `pending`;
      archive when sold, delete when never sold.
- [ ] Admin: role change, block/unblock, last-admin 409, product moderation with reasons,
      order/payment search, **no** "mark paid" control exists.
- [ ] AI: loading → results; forced provider failure → fallback products + banner; 429 countdown.
- [ ] Blocked account: every authenticated call fails immediately with a clear dialog + sign-out.

**Technical**

- [ ] Every route has loading, error, empty and not-found coverage.
- [ ] Guards run server-side; no role/identity in any request body; JWT only in memory.
- [ ] `params`/`searchParams` awaited everywhere; `next build` green; ESLint green.
- [ ] Reduced-motion respected; no layout shift between skeleton and content.
- [ ] No secrets in the bundle; `.env.local` gitignored.
- [ ] Zero console errors/warnings in production.

**Deployment**

- [ ] Live health check green; no CORS/404/504 from the live frontend.
- [ ] Reload on a private page keeps the session.
- [ ] Production Stripe webhook returns 200s; full purchase completes on the live site.
- [ ] README (name, purpose, live URL, features, packages) pushed.

---

## 20. Risks and mitigations

| # | Risk | Mitigation |
|---|---|---|
| R1 | Backend not implemented yet (B1) — nothing to integrate against | Contract-first: `apiFetch` seam + `NEXT_PUBLIC_USE_MOCKS` adapter generated from `docs/openapi.yaml`; swap to real API with one env var |
| R2 | Contract drift between docs and the eventual Express build | Treat `openapi.yaml` as the source of truth; keep `types/models.ts` + `constants.ts` in one place; add a contract smoke test per phase |
| R3 | JWKS / auth server unavailable → all protected calls fail | Surface `503 SERVICE_UNAVAILABLE` as "auth service unreachable, retry" instead of a logout loop |
| R4 | Stale role in the cookie cache after approval/promotion | Every role-sensitive transition forces `disableCookieCache` session refetch |
| R5 | Webhook never arrives on the success page | Poller + explicit "still processing" state + manual recheck; never an error |
| R6 | `by-ids` 3-id limit vs 20-item carts | Chunked parallel hydration (§11.2) |
| R7 | Large uploads through Vercel | Presigned **direct-to-storage** PUT with progress (never proxied through Next) |
| R8 | Animation jank on low-end mobile | transform/opacity-only budget, capped staggers, `reducedMotion` |
| R9 | XSS via `fullDescription` | Sanitized markdown pipeline, no unsanitized `dangerouslySetInnerHTML` |
| R10 | CORS mismatch on preview deploys | Per-environment `CLIENT_URL` on the backend; documented in §17.3 |

---

## 21. Open questions for the backend

> 📌 Saved as a standalone, checkable list in [`docs/OPEN_QUESTIONS.md`](./OPEN_QUESTIONS.md)
> — update **both** files when an answer arrives.

### Resolved

| # | Question | Resolution |
|---|---|---|
| Q1 | Do sellers share buyer purchase permissions? Contract §3.1 says "everything buyer can", but `/api/orders/*`, `/api/downloads/*`, `/api/reviews/*` and `/api/users/me/wishlist` are all gated `requireRole('buyer')`. | **Sellers cannot purchase.** Role gates are exact-match; the capability model in §7.4 is authoritative. → **Action for the backend:** correct the §3.1 prose in `API_CONTRACT.md` (the middleware behaviour needs no change). |
| Q3 | Is `fullDescription` HTML or Markdown? | **Markdown**, rendered through a sanitizing pipeline. |

### Still open (safe default already chosen)

| # | Question | Frontend default until answered |
|---|---|---|
| Q2 | Exact Stripe return URLs and query param name (`session_id` vs `sessionId`), and how the backend derives them (env `CLIENT_URL` vs request header)? | Routes `/checkout/success`, `/checkout/cancel`; accept **both** param names |
| Q4 | Which optional features are enabled (coupons, wishlist, comparison, product versions)? | Build wishlist + comparison; coupons behind a feature flag; versions in the seller edit form |
| Q5 | How do preview deployments get CORS? | Dedicated preview API domain with `CLIENT_URL` covering it |
| Q6 | Does `GET /api/payments/status` send `Retry-After`? Is `data` always present on `AI_UPSTREAM_ERROR`? | Poll on a fixed 2.5s cadence; render fallback `data` only if present |
| Q7 | Is imgbb (or another host) the expected image upload path for `thumbnail`/`previewImages`? | imgbb via `NEXT_PUBLIC_IMGBB_API_KEY` (cohort pattern D4) |
| Q8 | "Manage seller orders" — are read-only sales views sufficient, or are seller-side order actions (cancel/refund/fulfil) expected? | **Read-only**: only `GET /api/seller/sales` exists; order status is webhook-only by design. New mutations would require backend endpoints. |

---

## 22. Related documents

- [`AGENTS.md`](../AGENTS.md) — working rules for agents/devs building this repo (derived from this plan).

- [`docs/ROUTE_MAP.md`](./ROUTE_MAP.md) — routes, layouts, guards, nav matrix, endpoint map.
- [`docs/DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) — brand, tokens, component & layout guidelines.
- [`docs/OPEN_QUESTIONS.md`](./OPEN_QUESTIONS.md) — saved backend questions with status.
- `../pixelmart-server/docs/API_CONTRACT.md` — 78-endpoint contract (source of truth).
- `../pixelmart-server/docs/openapi.yaml` — machine-readable OpenAPI 3.0.3.
- `../pixelmart-server/docs/DATABASE_SCHEMA.md` — six collections, projections, indexes.
