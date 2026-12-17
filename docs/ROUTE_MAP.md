# PixelMart — Route Map

> Complete frontend route inventory for `pixelmart-client`: file path, URL, access rule,
> layout/nav, data sources (Express endpoints), rendering and states.
> Companion: [`docs/IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md).
> Endpoint numbers refer to `../pixelmart-server/docs/API_CONTRACT.md` §6.

---

## 1. Conventions

- **Route groups** `(auth)`, `(root)`, `(dashboard)` organise shells; they never appear in URLs.
- **Access** column: `Public` · `Auth` (any signed-in user) · `Buyer` · `Seller` · `Admin`
  — enforced **server-side** in the layout/page via `requireAuth()` / `requireCapability()`.
  Guards are UX; Express re-validates role + ownership on every API call.
- **Render**: `SSR` = Server Component fetching Express directly · `CSR` = Client Component
  with TanStack Query.
- **States** = the four mandated UI states implemented on that route:
  `L` loading skeleton · `E` error boundary/retry · `N` empty state · `404` not-found.
- All Express calls use the `{ success, message, data }` envelope through `lib/api.ts` (CSR)
  or `lib/api-server.ts` (SSR).

---

## 2. Route groups and layouts

| Group | URL prefix | Layout file | Shell | Guard |
|---|---|---|---|---|
| `(auth)` | `/login`, `/signup` | `src/app/(auth)/layout.tsx` | centred card + brand panel | if already signed in → their dashboard root (`getDashboardRoot`) |
| — | `/auth/callback` | `src/app/auth/callback/page.tsx` (no group) | full-screen spinner | reads the session itself — must NOT sit in `(auth)`, whose signed-in redirect would skip the JWT warm-up |
| `(root)` | everything public | `src/app/(root)/layout.tsx` | `Navbar` + `Footer` + mobile nav | none (public) |
| `(dashboard)` | `/dashboard/**` | `src/app/(dashboard)/layout.tsx` | `DashboardShell` (sidebar + header) | `requireAuth()`; cookie presence pre-checked in `proxy.ts` |
| — | nested | `src/app/(dashboard)/dashboard/seller/layout.tsx` | seller nav section | `requireCapability("sell")` |
| — | nested | `src/app/(dashboard)/dashboard/admin/layout.tsx` | admin nav section | `requireCapability("moderate")` |
| — | nested | `src/app/(dashboard)/dashboard/(buyer)/layout.tsx` | buyer nav section (overview, purchases, downloads, …) | ROUTE_MAP §11 role branch: buyer renders; seller/admin at exact `/dashboard` → their root, on any other buyer path → `/unauthorized` |

`proxy.ts` (Next 16 — **not** `middleware.ts`): matcher `/dashboard/:path*`,
`/checkout/:path*`, `/wishlist` → no session cookie → redirect `/login?next=…`.
Roles are never decided here (no DB in the proxy); layouts stay authoritative.

---

## 3. System routes

| URL | File | Purpose | States |
|---|---|---|---|
| `/error` (boundary) | `src/app/error.tsx` | Global client error boundary: message + **Retry** + Back to Home | E |
| any unmatched URL | `src/app/not-found.tsx` | Themed not-found: illustration, search box, home/explore links (also reached via `notFound()` on API 404) | 404 |
| `/unauthorized` | `src/app/(root)/unauthorized/page.tsx` | 403 — wrong role/ownership: "You don't have access" + role-aware CTA | E |
| segment `loading.tsx` | `(root)/loading.tsx`, `dashboard/loading.tsx`, `products/[id]/loading.tsx` | Route-matched skeletons | L |
| `/robots` | `src/app/robots.ts` | Sitemap + allow public, disallow `/dashboard`, `/checkout` | — |
| `/sitemap` | `src/app/sitemap.ts` | Static routes + top product URLs from the API | — |
| `/dev/verify` | `src/app/dev/verify/page.tsx` | **Dev-only** (404s in production): §13.1 error-map gallery + live contract smoke through `apiFetch` — plan §13.1 acceptance, R2 smoke per phase | E |

---

## 4. Auth routes (`(auth)`)

| URL | File | Access | Data / action | States |
|---|---|---|---|---|
| `/login` | `(auth)/login/page.tsx` | Guest | `authClient.signIn.email` → warm JWT → `router.replace(next ?? "/dashboard")` | L (submit), E (bad credentials toast) |
| `/signup` | `(auth)/signup/page.tsx` | Guest | `authClient.signUp.email({name,email,password})` — role never sent (server forces `buyer`); password rule ≥6/1 upper/1 lower mirrored inline | L, E |
| `/auth/callback` | `auth/callback/page.tsx` (outside `(auth)`) | Guest | Google OAuth completion: read session → `GET /api/auth/token` → toast → route by capability | L, E |
| *(buttons on both pages)* | — | — | `authClient.signIn.social({ provider: "google", callbackURL: "/auth/callback" })` | L |
| *(sign-out)* | `components/layout/user-menu.tsx` | Auth | `clearJwtToken()` → `authClient.signOut()` → `/` (cart preserved) | L |

**Next API route:** `src/app/api/auth/[...all]/route.ts` → `toNextJsHandler(auth)` — the only
route handler in the app. Serves `sign-up/email`, `sign-in/email`, `sign-in/social`,
`sign-out`, `token`, `get-session`, `jwks` (consumed by Express).

---

## 5. Public routes (`(root)`)

| URL | File | Access | Render | Express endpoints | States |
|---|---|---|---|---|---|
| `/` | `(root)/page.tsx` | Public | SSR | `GET /api/products/featured`, `/api/products/trending`, `/api/products/recent`, `/api/sellers/featured`, `/api/reviews/featured`, `GET /api/categories` | L, E, N |
| `/products` | `(root)/products/page.tsx` | Public | SSR (CSR filter toolbar) | **`GET /api/products`** (q, category, minPrice, maxPrice, minRating, fileType, software, sort, page, limit=12), `GET /api/categories` | L, E, N |
| `/products/[id]` | `(root)/products/[id]/page.tsx` | Public (approved only) | SSR + CSR reviews | `GET /api/products/{id}`, `GET /api/products/{id}/reviews`, `GET /api/products?category=…&limit=4` (related), `POST /api/reviews` / `PATCH` / `DELETE` (CSR) | L, E, **404** (API 404 → `notFound()`), N (no reviews) |
| `/sellers/[id]` | `(root)/sellers/[id]/page.tsx` | Public | SSR | `GET /api/sellers/{id}` (store + paginated approved products) | L, E, 404, N |
| `/compare` | `(root)/compare/page.tsx` | Public | CSR | `GET /api/products/by-ids?ids=` (≤3) | L, E, N (0/1 ids → CTA) |
| `/discover` | `(root)/discover/page.tsx` | Public (rate-limited) | CSR | **`POST /api/ai/recommendations`** `{ query, limit }` | L (skeleton grid), E, N; **502 renders fallback `data` + banner**; **429 countdown** |
| `/wishlist` | `(root)/wishlist/page.tsx` | **purchase — buyer only** | CSR | `GET /api/users/me/wishlist`, `POST …/wishlist`, `DELETE …/wishlist/{productId}` | L, E, N |
| `/cart` | `(root)/cart/page.tsx` | Public for guests & buyers; **blocked for seller/admin** | CSR | `GET /api/products/by-ids` **chunked by 3** (≤20 items → ≤7 parallel calls) | L, E, N (empty cart) |

### 5.1 Catalog query parameters (`/products`)

| Param | Type | Values | UI control |
|---|---|---|---|
| `q` | string | 2–100 chars | navbar/hero search + toolbar search (debounced 300ms) |
| `category` | enum | 11 values from `GET /api/categories` | filter sidebar select |
| `minPrice` / `maxPrice` | number ≥ 0 | — | price range inputs/slider |
| `minRating` | int | 1–5 | star filter |
| `fileType` | enum | 12 values | file-type select |
| `software` | string | exact match | software input |
| `sort` | enum | `newest`(default, omitted) · `price_asc` · `price_desc` · `best_selling` · `rating` | sort select |
| `page` | int ≥ 1 | default `1` (omitted) | pagination bar |
| `limit` | fixed | `12` (not user-exposed) | — |

Rules: any filter change resets `page=1`; every active param renders a removable chip +
"Clear all"; `total`/`totalPages` come from `data.pagination`; API `400` → error state, not
a crash.

---

## 6. Cart, checkout and payment result

| URL | File | Access | Flow | States |
|---|---|---|---|---|
| `/checkout` | `(root)/checkout/page.tsx` | **purchase — buyer only** (proxy + layout) | Review lines (read-only, hydrated from `by-ids`) → optional coupon → `POST /api/orders/checkout` `{ items:[{productId,quantity}], couponCode? }` → persist `{orderNo, sessionId}` to `sessionStorage` → `window.location.href = data.checkout.url` | L (submit), E (`400` → toast + back to cart, `429` countdown, `503` retry), N (empty cart → CTA) |
| `/checkout/success` | `(root)/checkout/success/page.tsx` | Public (session id in URL) | Reads `session_id` **or** `sessionId` → **polls `GET /api/payments/status?sessionId=`** every 2.5s (max ~30s) → `recorded:true` → clear purchased cart items → success | L (polling spinner), E (timeout → "still processing" + manual recheck), 404-ish (missing param → error card) |
| `/checkout/cancel` | `(root)/checkout/cancel/page.tsx` | Public | Explains nothing was charged; order stays `pending`; CTAs: Return to cart / Keep browsing | N |

> This page **never writes anything** — the Stripe webhook is the only source of truth
> (contract §6.11). There is deliberately no "mark paid" UI anywhere in the app.
>
> **Sellers and admins cannot purchase.** `/cart`, `/checkout` and `/wishlist` all guard with
> `requireCapability("purchase")` → `/unauthorized`, the cart badge and Buy/Add-to-cart CTAs
> do not render for them, and product pages show the hint *"Seller accounts can't purchase —
> sign in with a buyer account."* The API's exact-match `requireRole('buyer')` rejects the
> same call server-side.

---

## 7. Buyer dashboard (`/dashboard/**`, capability `purchase` — **buyer only**)

| URL | File | Express endpoints | States |
|---|---|---|---|
| `/dashboard` | `dashboard/page.tsx` | `GET /api/users/me/stats` | L, E, N — renders the buyer overview; **redirects sellers → `/dashboard/seller` and admins → `/dashboard/admin`** |
| `/dashboard/orders` | `dashboard/orders/page.tsx` | `GET /api/orders` (`status`, `page`, `limit=10`) | L, E, N |
| `/dashboard/orders/[id]` | `dashboard/orders/[id]/page.tsx` | `GET /api/orders/{id}` (accepts `_id` **or** `orderNo`), `GET /api/downloads/{productId}` per item | L, E, **404** (someone else's order → 404 by design) |
| `/dashboard/downloads` | `dashboard/downloads/page.tsx` | `GET /api/orders?status=paid` + `GET /api/users/me/stats` (`recentDownloads`) | L, E, N (no purchases) |
| `/dashboard/reviews` | `dashboard/reviews/page.tsx` | `GET /api/reviews/me`, `PATCH /api/reviews/{id}`, `DELETE /api/reviews/{id}` | L, E, N |
| `/dashboard/wishlist` | `dashboard/wishlist/page.tsx` | `GET /api/users/me/wishlist`, `DELETE …/wishlist/{productId}` | L, E, N |
| `/dashboard/become-seller` | `dashboard/become-seller/page.tsx` | `GET /api/seller-applications/me`, `POST /api/seller-applications` | L, E, N — states `none / pending / approved / rejected` (rejection reason shown; re-apply allowed only after `rejected`, `409` handled) |
| `/dashboard/profile` | `dashboard/profile/page.tsx` | `GET /api/users/me`, `PATCH /api/users/me` (allowlist `name, phone, bio, image`) → session refetch with `disableCookieCache` | L, E |

> `/dashboard/profile` is **shared by buyer, seller and admin** (guard: session only) — only
> `/dashboard/seller/profile` is separate, because store settings write different fields.

**Buyer nav:** Overview · Purchases · Downloads · Reviews · Wishlist · Become a Seller · Profile

---

## 8. Seller dashboard (`/dashboard/seller/**`, capability `sell`)

Guard: `requireCapability("sell")` in `dashboard/seller/layout.tsx` → otherwise
`/unauthorized`.

| URL | File | Express endpoints | States |
|---|---|---|---|
| `/dashboard/seller` | `dashboard/seller/page.tsx` | `GET /api/seller/stats` (overview, monthlySales, bestSellers) | L, E, N |
| `/dashboard/seller/products` | `dashboard/seller/products/page.tsx` | `GET /api/seller/products` (`status`, `q`, `sort`, `page`, `limit`) | L, E, N |
| `/dashboard/seller/products/new` | `dashboard/seller/products/new/page.tsx` | `POST /api/seller/products/upload-url` → **presigned PUT direct to storage** → `POST /api/seller/products` (lands `pending`) | L (upload progress), E (`400` file missing/mismatch → field error) |
| `/dashboard/seller/products/[id]/edit` | `dashboard/seller/products/[id]/edit/page.tsx` | `GET /api/seller/products/{id}`, `PATCH /api/seller/products/{id}` (important edit → status resets to `pending`, banner explains), `DELETE /api/seller/products/{id}` (archive if sold), `PATCH …/versions` (optional update note) | L, E, 404 |
| `/dashboard/seller/sales` | `dashboard/seller/sales/page.tsx` | `GET /api/seller/sales` (`from`, `to`, `page`, `limit`) | L, E, N |
| `/dashboard/seller/earnings` | `dashboard/seller/earnings/page.tsx` | `GET /api/seller/earnings` (summary + history + pagination) | L, E, N |
| `/dashboard/seller/reviews` | `dashboard/seller/reviews/page.tsx` | `GET /api/seller/reviews` (`productId`, `rating`, `page`) — **read-only** | L, E, N |
| `/dashboard/seller/profile` | `dashboard/seller/profile/page.tsx` | `PATCH /api/seller/profile` (`storeName`, `storeDescription`, `phone`, `bio`, `image`) → session refetch (store name backfills products server-side) | L, E |

**Seller nav:** Overview · Products (+ New) · Sales/Orders · Earnings · Reviews (read-only) ·
Store Profile — **the seller section only**. Sellers hold no purchase capability, so no buyer
section (Purchases, Downloads, Reviews, Wishlist, Become a Seller) is reachable: those routes
answer `/unauthorized` and their API calls are rejected by the exact-match `requireRole('buyer')`.
Shared `/dashboard/profile` remains available.

---

## 9. Admin dashboard (`/dashboard/admin/**`, capability `moderate`)

Guard: `requireCapability("moderate")` in `dashboard/admin/layout.tsx`.

| URL | File | Express endpoints | States |
|---|---|---|---|
| `/dashboard/admin` | `dashboard/admin/page.tsx` | `GET /api/admin/stats` (totals, monthlySales, monthlyRegistrations, categoryDistribution) | L, E |
| `/dashboard/admin/users` | `dashboard/admin/users/page.tsx` | `GET /api/admin/users` (`q`, `role`, `status`, `page`) · `PATCH /api/admin/users/{id}/role` · `PATCH /api/admin/users/{id}/status` | L, E, N; `409` (last active admin) surfaced as toast |
| `/dashboard/admin/users/[id]` | `dashboard/admin/users/[id]/page.tsx` | `GET /api/admin/users/{id}` (incl. application info) | L, E, 404 |
| `/dashboard/admin/applications` | `dashboard/admin/applications/page.tsx` | `GET /api/admin/seller-applications` (`status`, `page`) · `PATCH …/{id}/approve` · `PATCH …/{id}/reject` **requires `reason` 5–500** | L, E, N; `409` already-decided |
| `/dashboard/admin/products` | `dashboard/admin/products/page.tsx` | `GET /api/admin/products` (`q`, `status`, `category`, `page`) | L, E, N |
| `/dashboard/admin/products/[id]` | `dashboard/admin/products/[id]/page.tsx` | `GET /api/admin/products/{id}` · `PATCH …/approve` · `PATCH …/reject` **reason required** · `PATCH …/archive` · `PATCH …/restore` · `DELETE …` (confirm dialog) | L, E, 404 |
| `/dashboard/admin/orders` | `dashboard/admin/orders/page.tsx` | `GET /api/admin/orders` (`q` = orderNo / 24-hex id / buyer email, `status`, `page`) | L, E, N |
| `/dashboard/admin/orders/[id]` | `dashboard/admin/orders/[id]/page.tsx` | `GET /api/admin/orders/{id}` (`_id` or `orderNo`) | L, E, 404 — **read-only; no status-changing control exists** |
| `/dashboard/admin/payments` | `dashboard/admin/payments/page.tsx` | `GET /api/admin/payments` (`q` transaction id, `status`, `page`) | L, E, N |
| `/dashboard/admin/reviews` | `dashboard/admin/reviews/page.tsx` | `GET /api/admin/reviews` (`status`, `productId`, `rating`) · `DELETE …/{id}` **reason required** (soft remove) · `PATCH …/{id}/restore` | L, E, N |
| `/dashboard/admin/coupons` *(optional)* | `dashboard/admin/coupons/page.tsx` | `GET/POST/PATCH/DELETE /api/admin/coupons` | L, E, N |

> Profile settings live at the shared `/dashboard/profile` (§7) — no admin duplicate.

**Admin nav:** Overview · Users · Applications · Products · Orders · Payments · Reviews ·
Coupons (if enabled) · Profile

---

## 10. Navigation matrix

Navbar (public shell):

| Item | guest | buyer | seller | admin |
|---|:---:|:---:|:---:|:---:|
| Home · Explore · AI Discover | ✅ | ✅ | ✅ | ✅ |
| Sellers (→ `/#sellers`, home anchor) | ✅ | ✅ | ✅ | ✅ |
| Search (→ `/products?q=`) | ✅ | ✅ | ✅ | ✅ |
| Buy / Add-to-cart / wishlist CTA on a product | ✅ (cart is local) | ✅ | ❌ hint: *"Seller accounts can't purchase"* | ❌ |
| Cart badge + drawer (`/cart`) | ✅ | ✅ | ❌ | ❌ |
| Wishlist (`/wishlist`) | 🔒 login | ✅ | ❌ | ❌ |
| "Become a Seller" | 🔒 login | ✅* | — | — |
| "Seller Dashboard" | — | — | ✅ | — |
| "Admin Dashboard" | — | — | — | ✅ |
| Account menu → Dashboard / Profile / Sign in / Sign out | sign in | ✅ | ✅ | ✅ |

\* hidden once an application is `pending`/`approved` (approval flips the role to `seller`,
at which point the purchase affordances disappear — see §6).

**Permissions → nav (approved model):** browse = everyone; publish/manage products, earnings,
own sales orders and the seller dashboard = `seller`; cart/checkout/downloads/reviews/wishlist
= `buyer` only; platform moderation = `admin`.

Dashboard sidebar sections by capability — see §7–§9. The same `getNavSections(role)` in
`lib/rbac.ts` drives navbar, sidebar and the `/dashboard` role router, so the three can never
disagree.

---

## 11. Redirect rules

| From | To | When |
|---|---|---|
| `/dashboard` | `/dashboard/admin` | session role = `admin` |
| `/dashboard` | `/dashboard/seller` | session role = `seller` |
| `/dashboard` | `/login?next=/dashboard` | no session (also pre-checked in `proxy.ts`) |
| `/dashboard/**` (wrong section) | `/unauthorized` | capability missing (e.g. buyer → `/dashboard/seller/**`) |
| `/login`, `/signup` | `/dashboard` (or `?next`) | already signed in |
| `/checkout`, `/wishlist` | `/login?next=…` | no session (also pre-checked in `proxy.ts` for both) |
| `/checkout`, `/wishlist`, `/cart` | `/unauthorized` | session role = `seller` or `admin` (no purchase capability) |
| `404` from Express (`NOT_FOUND`) | render `not-found.tsx` | product/order/seller missing or not visible |
| `403 FORBIDDEN` in a page | `/unauthorized` | ownership/role denial |
| `403 ACCOUNT_BLOCKED` anywhere | blocked dialog → `/login` after sign-out | `user.status = "blocked"` |

---

## 12. Complete route → endpoint matrix (contract coverage)

| Contract § | Endpoints | Consumed by |
|---|---|---|
| 6.1 Health | `GET /api/health` | deploy smoke test (not a page) |
| 6.2 Auth (7) | `/api/auth/sign-up/email`, `sign-in/email`, `sign-in/social`, `sign-out`, `token`, `get-session`, `jwks` | `app/api/auth/[...all]`, login/signup/callback, `jwt-token.ts` |
| 6.3 Users (3) | `GET/PATCH /api/users/me`, `GET /api/users/me/stats` | profile pages, `/dashboard`, downloads |
| 6.4 Wishlist (3) | `GET/POST/DELETE /api/users/me/wishlist[/{productId}]` | `/wishlist`, `/dashboard/wishlist`, product card heart |
| 6.5 Cart (3, optional) | `GET/PUT/DELETE /api/users/me/cart[/{productId}]` | **not used** — cart is localStorage (contract default); seam ready in `store/cart.ts` |
| 6.6 Applications (2) | `POST /api/seller-applications`, `GET /api/seller-applications/me` | `/dashboard/become-seller` |
| 6.7 Categories (1) | `GET /api/categories` | home, catalog filters, seller product form |
| 6.8 Products (7) | list · featured · trending · recent · by-ids · detail · detail reviews | home, `/products`, `/products/[id]`, `/cart`, `/compare`, related |
| 6.9 Sellers (2) | `GET /api/sellers/featured`, `GET /api/sellers/{id}` | home, `/sellers/[id]` |
| 6.10 Orders (3) | `POST /api/orders/checkout`, `GET /api/orders`, `GET /api/orders/{id}` | `/checkout`, purchases list/detail |
| 6.11 Payments (2) | `GET /api/payments/status` · `POST /api/webhooks/stripe` | success page poller · **backend only** |
| 6.12 Downloads (1) | `GET /api/downloads/{productId}` | `download-button.tsx` |
| 6.13 Reviews (5) | featured · me · create · update · delete | home, `/products/[id]`, `/dashboard/reviews` |
| 6.14 Seller (12) | upload-url · products CRUD · versions · sales · earnings · stats · reviews · profile | `/dashboard/seller/**` |
| 6.15 Admin (25) | stats · users(4) · applications(3) · products(6) · orders(2) · payments(1) · reviews(3) · coupons(4) | `/dashboard/admin/**` |
| 6.16 AI (1) | `POST /api/ai/recommendations` | `/discover` |
| — | `POST /api/webhooks/stripe` | never called by the frontend |

Unused by design: the optional persisted-cart endpoints (§6.5) and `PATCH /api/seller/products/{id}/versions`
is wired but optional. Everything else in the 78-endpoint contract is mapped to a route above.

**Mock adapter coverage** (`NEXT_PUBLIC_USE_MOCKS=1`, plan §5.2): Phase 2 serves §6.3
(`GET/PATCH /api/users/me`), §6.7, §6.8, §6.9 and the featured subset of §6.13 through
`lib/mocks/**` — everything `/dev/verify` smoke-tests. Remaining sections are added to the
route table with their phases.

---

## 13. State coverage per route type

| Route type | Loading | Error | Empty | Not found |
|---|---|---|---|---|
| Public SSR page | segment `loading.tsx` skeleton | segment `error.tsx` + API `ErrorState` | `EmptyState` with CTA | `notFound()` → `not-found.tsx` |
| CSR list/table | `SkeletonGrid` / `SkeletonTable` | `ErrorState` + Retry | `EmptyState` | — (in-list missing rows are dropped by the API) |
| Detail page | skeleton detail | `ErrorState` | `EmptyState` (no reviews) | `notFound()` |
| Form/mutation | button spinner + disabled | field errors / toast | — | — |
| Payment result | polling spinner | timeout "processing" card | — | missing param card |
| Auth | submit spinner | credential toast | — | — |
| Guarded page | "Checking access…" (`RoleGuard` Suspense) | — | — | `/unauthorized` on capability miss |
