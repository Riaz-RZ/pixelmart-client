# AGENTS.md — PixelMart client

Working instructions for AI agents (and humans) building **pixelmart-client**: a premium
digital-product marketplace. This file is the *rules*; the docs are the *spec*:

| Doc | Contains |
|---|---|
| [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md) | architecture, API layer, auth flow, state, phases, risks |
| [`docs/ROUTE_MAP.md`](docs/ROUTE_MAP.md) | every route, guard, state, endpoint mapping, nav matrix |
| [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) | brand, tokens, component/layout/a11y specs |
| [`docs/OPEN_QUESTIONS.md`](docs/OPEN_QUESTIONS.md) | backend questions — check status before building affected features |
| `../pixelmart-server/docs/API_CONTRACT.md` + `openapi.yaml` | 76-endpoint contract (source of truth) |

---

## 0. Golden rules

1. **Backend authorization is authoritative.** The frontend's guards, hidden buttons and
   redirects are **UX only**. Never implement (or rely on) business authorization solely in
   the frontend. The Express API re-checks role + ownership on every request; if the API
   would reject it, the UI must not pretend otherwise — and if the UI hides something, the
   API must still refuse it. See §5.
2. **No unnecessary dependencies.** Prefer what the stack already provides (Next.js,
   Tailwind, shadcn/ui). Adding a package needs a concrete reason stated in the PR; check
   first whether the need is 20 lines of existing-toolkit code.
3. **No duplicated code.** One seam per concern: `lib/api.ts` (HTTP), `lib/queries/**`
   (endpoints), `lib/rbac.ts` (roles/nav), shared `components/**` (UI). If you're copying a
   component or query between dashboards, extract it instead.
4. **Maintainable components.** Small, composed, token-driven, intent-named variants; every
   data component ships with its loading/error/empty/not-found states (§7).
5. **Docs are the spec.** If code and docs disagree, stop and flag it — don't silently
   diverge. Update the doc in the same change when behavior changes.

## Implementation status

- Phases 0–8 are implemented in the frontend scaffold and mock/API integration.
- Phase 8 includes seller product CRUD UI, sales, earnings, seller statistics and
  Recharts-based monthly/best-seller charts.
- The Downloads buyer navigation item is intentionally removed until private file
  downloads are implemented by the v2 backend; do not restore it as a placeholder.
- Phase 9 includes admin user, application, product, order, payment and review
  management. Payment/order status mutations remain forbidden in the frontend.
- Home page and admin overview are spec-aligned: search lives **only in the hero**
  (the navbar carries navigation/account actions), product cards show a category
  eyebrow, the trust band is the four brief pillars, and the admin overview renders
  seven stat cards plus revenue, registration and category-distribution charts.
  The hero's floating product-tile backdrop (`hero-backdrop.tsx`) is decorative
  only: `aria-hidden` + `pointer-events-none`, real featured thumbnails, lazy
  images (never competing with the H1 for LCP), a veil on `var(--color-background)`
  for contrast in both themes, `hidden lg:block` (accent tile `xl`-only), and
  `motion-reduce:animate-none` on the drift. It must never receive focus,
  intercept clicks, or delay the static hero copy.

---

## 1. Stack (fixed — do not substitute)

Next.js **16** (App Router, Turbopack) · React · **TypeScript strict** · **Tailwind CSS 4**
(CSS-first, no `tailwind.config.js`) · **shadcn/ui** · Better Auth + MongoDB adapter ·
TanStack Query · Zustand · Framer Motion · react-hook-form + zod · next-themes · sonner ·
lucide-react · recharts (dashboards only).

- Tailwind 4: `@import "tailwindcss"`, `@theme inline`, `@custom-variant dark` in
  `globals.css`. All visual values come from tokens (DESIGN_SYSTEM §2).
- shadcn/ui: `components.json` present; extend primitives with `cva`, don't fork them.
- shadcn-installed Radix primitives in use: dialog, dropdown-menu, label, popover, slot
  (`@radix-ui/react-*` in package.json) — popover powers the admin user status menu.
  Don't add further packages without a stated reason (§13).

## 2. Next.js conventions

- **App Router only**; route groups `(auth)`, `(root)`, `(dashboard)` attach shells and
  never appear in URLs.
- **Async `params` / `searchParams`**: always `const { id } = await props.params`. Type
  pages with `PageProps<'/products/[id]'>`.
- **`proxy.ts`, not `middleware.ts`** (Next 16). Proxy only checks session-cookie presence
  on `/dashboard/:path*`, `/checkout/:path*`, `/wishlist` → redirect to `/login?next=…`.
  **It never decides roles** (no DB there); layouts are the authoritative guards (§5).
- Server Components by default; add `"use client"` only at the leaf that needs hooks/state.
- Public pages fetch on the server via `lib/api-server.ts`; client lists/mutations use
  TanStack Query. `notFound()` on API `404` → themed `not-found.tsx`.
- Per-segment `loading.tsx` + `error.tsx` on every data-heavy route (§7).
- `import "server-only"` in `lib/auth.ts`, `lib/session.ts`, `lib/api-server.ts` (auth
  paths).
- Metadata/SEO from `layout.tsx` on public routes; `NEXT_PUBLIC_SITE_URL` canonical.
- `next/image` with `images.remotePatterns` (thumbnail host + storage endpoint).
- No `getServerSideProps`-style patterns, no API routes except `app/api/auth/[...all]`
  (Better Auth). All data calls go browser → Express directly with the Bearer JWT.

## 3. TypeScript rules

- `strict: true`; no `any`, no `as` casts to silence the compiler; narrow with zod at the
  boundary.
- `types/api.ts` holds `ApiEnvelope<T>`, `ApiErrorBody`, `ErrorCode`, `Pagination<T>`;
  `types/models.ts` mirrors API contract §5 (`User`, `Product`, `Order`, `Review`, …).
  **Contract change ⇒ update types first.**
- API responses are always `ApiEnvelope`-shaped; never hand-roll response types inline.
- Components take typed props; variant strings are `cva`-defined unions, not `string`.
- Env access: `process.env.NEXT_PUBLIC_*` in `lib/config.ts` typed once — no scattered
  `process.env` reads.
- No `enum`; use `const` object unions (`as const`) for status/category/fileType lists
  (single location: `lib/constants.ts`).

## 4. Folder & code organization

```
src/
├── app/            # routes only — pages/layouts/loading/error/not-found
├── lib/            # api.ts, api-server.ts, auth.ts, session.ts, jwt-token.ts,
│                   # rbac.ts, queries/**, constants.ts, config.ts, upload.ts
├── store/          # Zustand (cart only)
├── hooks/          # use-cart, use-debounce, use-catalog-filters, use-media-query…
└── components/
    ├── ui/         # shadcn primitives (never edited beyond tokens/variants)
    ├── layout|product|catalog|cart|checkout|reviews|ai|download/
    ├── dashboard/  # shell, nav-config, stat-card, data-table, status-badge, dialogs/
    ├── states/     # empty-state, error-state, not-found-state, skeletons, spinner
    └── motion/     # fade-up, stagger, reveal (thin wrappers)
```

Rules:

- `lib/queries/**` is the **only** place that knows endpoint paths; components never call
  `fetch` or hardcode URLs.
- Pages compose; they don't re-implement card/table/badge internals (DESIGN_SYSTEM §15).
- Naming: files `kebab-case.tsx`; components PascalCase; one main export per file.
- Keep files reviewable: if a page exceeds ~300 lines, split into
  `components/<domain>/` pieces. Dashboards share furniture — buyer/seller/admin differ by
  `nav-config.ts` data and page content only.

## 5. Role protection & authorization (read carefully)

### 5.1 The model (approved)

| Capability | buyer | seller | admin |
|---|:---:|:---:|:---:|
| `browse` — public catalog, search, product/seller pages, AI discover | ✅ | ✅ | ✅ |
| `purchase` — cart, checkout, downloads, reviews, wishlist, buyer dashboard | ✅ | ❌ | ❌ |
| `sell` — seller dashboard, publish/manage own products, earnings, own sales, store profile | ❌ | ✅ | ❌ |
| `moderate` — admin dashboard (users, applications, products, orders, payments, reviews) | ❌ | ❌ | ✅ |

**Sellers cannot purchase** (contract §3.1 prose is wrong; middleware is exact-match —
see B15/Q1). Signup always creates `buyer`; there is no role picker in the UI.

### 5.2 What the frontend does (and doesn't)

- `lib/rbac.ts`: `getNavSections(role)` (one source for navbar/sidebar/`/dashboard`
  router), `hasCapability()`.
- Server guards in layouts: `requireAuth()` → `/login?next=…`;
  `requireCapability(cap)` → `/unauthorized`. Client `<RoleGuard>` wraps children in
  `Suspense`. Read sessions with `disableCookieCache: true` on role-sensitive transitions
  (approval, admin role change) so changes apply without re-login.
- **Role-hiding, not role-disabling:** never render an affordance a role can't use — no
  disabled Buy button for sellers, the CTA is replaced by the hint *"Seller accounts can't
  purchase — sign in with a buyer account."*
- **Never** put a role/ownership claim in a request body, localStorage, or a query param.
  Identity comes only from the verified JWT/session.
- **Never** build business rules in the frontend: no "confirmed" toggles, no client-side
  price/discount math as truth, no permission checks that exist only in React. The UI may
  *mirror* authorization to improve UX; the API must *enforce* it. If an endpoint lacks a
  backend guard, that's a backend bug — report it, don't patch it in the client.
- Redirects (ROUTE_MAP §11): `/dashboard` → seller/admin sections by role;
  `/checkout`,`/wishlist`,`/cart` → `/unauthorized` for seller/admin; capability miss →
  `/unauthorized`; `403 FORBIDDEN` → `/unauthorized`; `403 ACCOUNT_BLOCKED` → dialog +
  sign-out.

## 6. API integration

Single seam — `lib/api.ts`:

```ts
apiFetch<T>(path, init)   // prefix NEXT_PUBLIC_API_URL, Bearer JWT, JSON, cache: no-store
apiGet/apiPost/apiPatch/apiDelete
```

- Envelope: `{ success, message, data }`. Non-2xx or `success:false` → `ApiError`
  carrying `status`, `code`, `message`, `data`, `retryAfter`.
- Network failure → `ApiError(0, "NETWORK_ERROR", …)`.
- **401:** clear cached token → refetch `GET /api/auth/token` → retry **once**; second 401
  throws (caller redirects to login).
- `Retry-After` on 429 → `ApiError.retryAfter` (AI countdown, rate-limit toasts).
- `NEXT_PUBLIC_USE_MOCKS=1` swaps in a contract mock adapter at this seam only (backend is
  design-only until implemented) — call sites never change.
- Server reads: `lib/api-server.ts` (`apiServer` public, `apiServerAuth` mints JWT);
  `404` → `notFound()`.
- Client state: **TanStack Query** (staleTime 60s) — queries in `lib/queries/**`, one
  invalidation map for mutations (checkout → orders+stats+cart; review → reviews+stats;
  product CRUD → product lists+seller stats). **Cart**: Zustand persist (ids + qty only,
  localStorage; hydrate products via `GET /api/products/by-ids` **chunked ≤3 ids** in
  parallel). **Filters**: URL search params only (`use-catalog-filters`), any change
  resets `page=1`.
- Never store the JWT in localStorage/cookies from app code — in-memory cache in
  `lib/jwt-token.ts` only (exp − 30s).

## 7. Loading, error, empty, not-found states

**Every route renders all four** (plan §13.2, DESIGN_SYSTEM §10):

| State | Rule |
|---|---|
| Loading | per-segment `loading.tsx` with skeletons **matching final geometry** (no layout shift); shimmer is CSS-only; button spinners keep width |
| Error | `error.tsx` + `ErrorState` with Retry; map API codes per plan §13.1; never show raw codes/stack traces; 503 → "service unreachable, retry", not a logout loop |
| Empty | `EmptyState` (icon + heading + explanation + one CTA) — empty ≠ error |
| Not found | API `404` → `notFound()` → `not-found.tsx`; capability miss → `/unauthorized` |

Edge cases that must not regress: role change mid-session (refetch session, nav updates,
purchase affordances disappear), blocked account (`ACCOUNT_BLOCKED` dialog + sign out),
Stripe webhook slower than poller (stuck "processing", never error), double-submit
(disabled while pending), AI 429 (visible countdown), rate-limited/failed AI 502 (fallback
`data` only if present), **empty catalog result set** (`totalPages === 0`: page 1 must
render `EmptyState` — the page clamp in `(root)/products/page.tsx` must never redirect a
request to the URL it is already on, or the page blanks before the empty state mounts).

## 8. Responsive design

- Mobile-first; verify at **360 / 768 / 1280**. Breakpoints: Tailwind defaults.
- Product grid 1/2/3/4-up at sm/md/lg/xl; filter rail ≥1024 else Sheet; dashboard sidebar
  ≥1024 (`Sidebar`) else header hamburger + `Sheet`; tables → stacked cards <768.
- Touch targets ≥44px on mobile; page padding `px-4 → px-6 → px-8`; hero type 40→60.
- Checkout: single column with sticky pay bar on mobile, summary rail ≥1024.
- No horizontal scroll anywhere; test with long titles, 200% zoom.

## 9. Accessibility

- WCAG AA contrast (use the pre-verified tokens — don't invent colors); visible focus ring
  everywhere; focus trapped/restored in dialogs & sheets.
- One `h1` per page; landmarks; `aria-current="page"` on active nav; `aria-live` for async
  results/toasts; `aria-busy` on loading regions.
- Icon-only buttons always have `aria-label`; decorative icons `aria-hidden`.
- Status = text + icon, never color alone. Skip link in both shells. Keyboard-operable
  tables/menus/filters; `Esc` closes overlays.
- `MotionConfig reducedMotion="user"`; animate only `opacity`/`transform`; entrances
  ≤400ms, hover ≤150ms, stagger ≤60ms (cap 12 items).

## 10. Design tokens & UI consistency

- Only semantic tokens from DESIGN_SYSTEM §2 in JSX (`bg-primary`, `text-muted-foreground`)
  — **no raw hex, no arbitrary px**. New value ⇒ token in `globals.css` first.
- Headings = Space Grotesk, body = Inter, IDs/money-in-tables = JetBrains Mono.
- One primary button per view; destructive actions always behind a confirm dialog (reason
  field where the API requires one: product reject, application reject, review removal —
  surface `409 CONFLICT` messages verbatim).
- Copy: sentence case, no exclamation marks, errors say what happened + what to do next.

## 11. Environment variables

`.env.example` must list exactly these (plan §16):

| Variable | Scope | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | public | Express base URL |
| `NEXT_PUBLIC_SITE_URL` | public | canonical origin, metadata, OAuth callback |
| `NEXT_PUBLIC_IMGBB_API_KEY` | public | image uploads (thumbnail/preview/avatar) |
| `NEXT_PUBLIC_USE_MOCKS` | public | `1` = contract mock adapter (pre-backend) |
| `BETTER_AUTH_SECRET` | server | Better Auth secret (matches backend HS256) |
| `BETTER_AUTH_URL` | server | this app's origin (`/api/auth/*`, `/jwks`) |
| `DB_URI` | server | MongoDB (same cluster/db as Express) |
| `DB_NAME` | server | `pixelmart` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | server | Google social sign-in |

Never add: Stripe keys (backend owns payments), AI keys (backend only), anything with a
secret to `NEXT_PUBLIC_*`. Commit `.env.example`, never `.env*` real values.

## 12. Better Auth configuration

- `lib/auth.ts` (server-only): `betterAuth({ database: mongodbAdapter(db), plugins:
  [admin(), jwt()], socialProviders: { google }, session: { cookieCache } })`
  — mirrors the proven `mentorlagbe-client` pattern; mounts at `app/api/auth/[...all]`.
  **Plain `jwt()`** (no custom keyring / `secondaryStorage`): signing keys live in
  Better Auth's `jwks` collection and sessions MUST persist to MongoDB — the earlier
  static-keyring + in-memory-storage attempts broke login (backend AGENTS §2, the
  approved 8-collection deviation).
- **Signup forces `role: "buyer"`** server-side (no client-supplied role).
- `lib/auth-client.ts`: `createAuthClient()` — `useSession`, `signOut`,
  `getSession({ query: { disableCookieCache: true } })` for role transitions.
- `lib/jwt-token.ts`: mint via `GET /api/auth/token`, in-memory cache until `exp − 30s`,
  `clearJwtToken()` on sign-out/401.
- `lib/session.ts`: `getSession()`, `requireAuth()`, `requireCapability()` (§5).
- Google callback: `<origin>/api/auth/callback/google` per environment.

## 13. Dependency & duplication policy

- Install nothing new without stating *why* in the change and confirming the existing
  toolkit can't do it. Suspects to decline: UI kits (shadcn exists), state libs beyond
  Zustand (one store), date/moment (use `Intl`/small helper), CSS-in-JS, axios (`fetch`
  is wrapped), icon packs (lucide only). Recharts is required only for dashboard charts.
- Before creating a component/hook/util: search `src/components`, `src/lib`, `src/hooks`.
  Three similar dashboards tables → **one** `DataTable`. Two price renderers → one `Price`.
- Query duplication: endpoint logic lives once in `lib/queries/**`; components import
  hooks, never re-implement fetch/invalidate.

## 14. Definition of done

- [ ] `npm run build` passes; ESLint clean; no `any`/`as` escapes
- [ ] Route works per `ROUTE_MAP.md` with **all four states** verified
- [ ] Guards behave per §5; nothing sensitive exists only in the frontend; API still
      enforces (no client-only authorization added)
- [ ] Responsive at 360/768/1280; keyboard + focus + reduced-motion OK
- [ ] Tokens only (no raw hex); no new dependency without justification; no duplicated
      component/query extracted-vs-copied decision recorded
- [ ] Docs updated if behavior changed; `OPEN_QUESTIONS.md` consulted for affected feature

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
