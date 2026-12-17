# PixelMart — UI/UX Design System

> **Status:** specification only — no UI implemented yet. This document defines *what* to
> build; [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) defines *how* (stack, state,
> architecture) and [`ROUTE_MAP.md`](./ROUTE_MAP.md) defines *where* (routes, guards).
>
> Everything here maps to real tokens in `src/app/globals.css` (Tailwind 4, CSS-first) and
> real components in `src/components/**`. No hardcoded hex, sizes, or durations in JSX.

---

## 1. Brand identity

### 1.1 Positioning

**PixelMart is a curated gallery for digital craft — not a shelf in a warehouse.**
Products are creative assets (templates, UI kits, icons, mockups, fonts, presets), so the
interface should feel closer to a design studio's portfolio than to a shopping cart funnel.

### 1.2 Design language: **"Ink & Ember"**

| Element | Meaning | Expression |
|---|---|---|
| **Ink** | the canvas, craft, seriousness | deep near-black surfaces in dark theme, warm paper in light theme, hairline borders, generous negative space |
| **Ember** | creative value, the spark | **one** confident gold accent — CTAs, active states, focus rings, key numbers. Used sparingly (target: accent covers ≤ 10% of any screen) |

### 1.3 Personality traits

1. **Curated, not cluttered** — fewer elements per screen, larger type, whitespace does the
   grouping (no boxes inside boxes inside boxes).
2. **Editorial** — oversized display headings, small uppercase eyebrow labels, section
   numbering (`01 — Catalog`), asymmetric hero layouts.
3. **Precise** — hairline borders (1px at 8–10% alpha), exact alignment on an 8px grid,
   monospace for data (order numbers, file names, prices in tables).
4. **Quietly alive** — motion is short and functional (§13); nothing bounces or loops.
5. **Consistent across worlds** — the public marketplace and the three dashboards share one
   token set; only density changes (§11).

### 1.4 Non-goals (what makes a "generic e-commerce template" — avoid)

- ❌ Rainbow gradients, glassmorphism everywhere, emoji icons
- ❌ Sale stickers, countdown timers, "BUY NOW!!" urgency patterns
- ❌ Blue/indigo default-Bootstrap palettes or stock shadcn default colors left unthemed
- ❌ Dense boxed layouts with visible grid lines on every element
- ❌ Animating everything: no parallax on scroll-jacking, no autoplay carousels

---

## 2. Design tokens

All tokens live as CSS variables in `globals.css`, wired to Tailwind 4 via `@theme inline`,
and to shadcn/ui via `:root` / `.dark` blocks. `@custom-variant dark (&:is(.dark *))`.

### 2.1 Color — brand scales (raw palette, used to build semantic tokens)

**Ember (accent) — the only brand hue:**

| Step | Hex | Use |
|---|---|---|
| `accent-50` | `#FFF9E6` | accent tint backgrounds (light theme) |
| `accent-100` | `#FFEFC2` | hover tint, badge bg |
| `accent-200` | `#FFE28A` | — |
| `accent-300` | `#FFD14D` | — |
| `accent-400` | `#FDC11A` | — |
| `accent-500` | `#F5B301` | **primary CTA background, active indicators, focus ring** |
| `accent-600` | `#DB9C00` | hover on light surfaces |
| `accent-700` | `#B07C00` | — |
| `accent-800` | `#8A6100` | **accent as TEXT on light backgrounds** (AA on white ✓) |
| `accent-900` | `#6B4A00` | — |

**Ink (neutral) — dark theme surface ladder:**

| Token | Hex | Use |
|---|---|---|
| `ink-950` | `#0A0B10` | `--background` (dark) |
| `ink-900` | `#121319` | `--card` (dark) |
| `ink-850` | `#171922` | elevated surface (dropdowns, sticky bars) |
| `ink-800` | `#1E2029` | `--input`, hover fills |
| `ink-700` | `#2A2D39` | strong borders, chart grid |
| `ink-400` | `#9BA1AE` | `--muted-foreground` (dark) |
| `ink-100` | `#E7E8EC` | primary text on dark |

**Paper (neutral) — light theme surface ladder:**

| Token | Hex | Use |
|---|---|---|
| `paper-50` | `#FAFAF9` | `--background` (light) |
| `paper-0` | `#FFFFFF` | `--card` (light) |
| `paper-100` | `#F4F4F5` | `--muted`, `--secondary` |
| `paper-200` | `#E9E9EB` | `--input` fills |
| `paper-500` | `#6B6F7A` | `--muted-foreground` (light) |
| `paper-900` | `#141419` | `--foreground` (light) |

### 2.2 Color — semantic tokens (what components actually consume)

| Token | Dark (`.dark`) | Light (`:root`) | Meaning |
|---|---|---|---|
| `--background` | `#0A0B10` | `#FAFAF9` | page canvas |
| `--foreground` | `#E7E8EC` | `#141419` | body text |
| `--card` | `#121319` | `#FFFFFF` | card / panel surface |
| `--card-foreground` | `#E7E8EC` | `#141419` | text on card |
| `--popover` | `#171922` | `#FFFFFF` | dropdown / sheet / dialog |
| `--primary` | `#F5B301` | `#F5B301` | **CTA fill, key accent surfaces** |
| `--primary-foreground` | `#14100E` | `#14100E` | text on primary (ink on gold ✓ ~10:1) |
| `--secondary` | `#1E2029` | `#F4F4F5` | neutral button fill |
| `--secondary-foreground` | `#E7E8EC` | `#141419` | |
| `--muted` | `#171922` | `#F4F4F5` | muted blocks, table headers |
| `--muted-foreground` | `#9BA1AE` | `#6B6F7A` | secondary text, placeholders |
| `--accent` | `#1E2029` | `#FFF9E6` | *neutral* hover tint (not the brand hue) |
| `--accent-foreground` | `#E7E8EC` | `#141419` | |
| `--destructive` | `#EF4444` | `#DC2626` | destructive fill |
| `--destructive-foreground` | `#FFFFFF` | `#FFFFFF` | |
| `--border` | `rgba(255,255,255,0.08)` | `rgba(10,11,16,0.10)` | hairline borders |
| `--input` | `#1E2029` | `#E9E9EB` | input backgrounds/borders |
| `--ring` | `#F5B301` | `#8A6100` | focus ring (AA on both canvases) |
| `--brand` | `#F5B301` | `#F5B301` | brand accent, always with `-foreground` pair |
| `--brand-foreground` | `#14100E` | `#14100E` | |
| `--brand-text` | `#F5B301` | `#8A6100` | accent **as text/link color** (AA per theme) |
| `--success` | `#22C55E` | `#16A34A` | success semantics |
| `--warning` | `#F59E0B` | `#D97706` | warning semantics (**never** the brand gold) |
| `--info` | `#38BDF8` | `#0284C7` | info / neutral-interactive |
| `--surface-2` | `#171922` | `#F4F4F5` | elevated panels, sticky bars |
| `--surface-3` | `#1E2029` | `#E9E9EB` | hover fills |

**Rules**

1. Components consume **semantic** tokens only — never a raw hex, never `accent-500`
   directly in JSX (use `bg-primary`).
2. One brand hue. Status colors (`success`/`warning`/`destructive`/`info`) are *semantics*,
   not decoration — never used as generic accents.
3. Gold ≠ warning: warnings always render **icon + text label** with `--warning`; gold is
   never used for status. Status is never conveyed by color alone (§15).
4. `--brand-text` on light (`#8A6100`) and `--brand` on dark (`#F5B301`) are the only
   text-safe accent colors; smaller accent text must use them.

### 2.3 Typography

**Families** (via `next/font/google`, `display: swap`, wired as `--font-display`,
`--font-sans`, `--font-mono`):

| Role | Font | Weights | Used for |
|---|---|---|---|
| `--font-display` | **Space Grotesk** | 500, 600, 700 | all headings, display numbers, logo wordmark |
| `--font-sans` | **Inter** | 400, 500, 600 | body, UI, forms, buttons |
| `--font-mono` | **JetBrains Mono** | 400, 500 | order numbers, file names/sizes, prices in tables, code-like data |

Rule: **headings never use Inter** — the display font is what makes the brand recognizable.
Never a third family.

**Scale** (line-height, letter-spacing included):

| Token | Size / LH | Tracking | Use |
|---|---|---|---|
| `display` | 60 / 64 (mobile 40/44) | `-0.03em` | home hero only, once per page |
| `h1` | 48 / 52 (mobile 32/38) | `-0.02em` | page titles (public) |
| `h2` | 36 / 42 (mobile 28/34) | `-0.02em` | section titles |
| `h3` | 24 / 32 | `-0.015em` | card group titles, dashboard page titles |
| `h4` | 20 / 28 | `-0.01em` | card titles, dialog titles |
| `body-lg` | 18 / 28 | `0` | hero subcopy, lead paragraphs |
| `body` | 16 / 24 | `0` | default copy |
| `body-sm` | 14 / 20 | `0` | tables, secondary UI, dashboard default |
| `caption` | 12 / 16 | `+0.04em` | helper text, timestamps |
| `label` | 12 / 16, UPPERCASE, 600 | `+0.08em` | eyebrow labels, table headers, section numbers |
| `mono` | 13 / 20 | `0` | orderNo, file names, IDs |

Density rule: public pages use `body`; dashboards default to `body-sm`; only headings and
money/hero numbers go larger.

### 2.4 Spacing, radius, elevation

- **Spacing:** Tailwind's 4px scale only (`1`–`96`). Layout rhythm:
  - page section vertical padding: `py-16 md:py-24`
  - card padding: `p-6` (public), `p-4` (dashboard/dense)
  - grid gutter: `gap-6` (public), `gap-4` (dashboard)
  - form field gap: `gap-5`; label→control: `mb-1.5`
- **Radius:**

| Token | Value | Use |
|---|---|---|
| `--radius-sm` | `8px` | inputs, buttons, chips |
| `--radius-md` | `12px` | cards, dialogs, dropdowns |
| `--radius-lg` | `16px` | feature panels, hero media |
| `--radius-xl` | `24px` | modals, sheets, large imagery |
| `--radius-full` | `9999px` | avatars, pills, badges |

- **Elevation:** dark theme = **borders, not shadows**; light theme = soft low-alpha
  shadows. Never both heavy.

| Level | Token | Value |
|---|---|---|
| rest | `shadow-sm` | `0 1px 2px rgba(10,11,16,.06)` |
| hover lift | `shadow-md` | `0 6px 24px rgba(10,11,16,.08)` (dark: + `border-primary/20`) |
| overlay | `shadow-xl` | `0 24px 60px rgba(10,11,16,.24)` — dialogs/sheets only |
| brand glow | `shadow-glow` | `0 8px 32px rgba(245,179,1,.18)` — primary CTA hover, dark theme only |

- **Z-index** (fixed scale, no arbitrary values): `sticky-nav 40` · `dropdown 50` ·
  `sheet/dialog 60` · `toast 70` · `command-palette 80`.

### 2.5 Motion tokens

| Token | Value | Use |
|---|---|---|
| `--ease-out-emphasized` | `cubic-bezier(0.16, 1, 0.3, 1)` | all entrances (matches plan §15) |
| `--duration-tap` | `150ms` | hover/press feedback |
| `--duration-base` | `250ms` | dropdowns, toggles, chips |
| `--duration-enter` | `400ms` | page/section entrances (≤500ms budget) |
| `--stagger` | `60ms` | grid reveal per item (cap 12 items mobile) |

---

## 3. Iconography & imagery

- **Icons:** `lucide-react` only, stroke `1.75`. Sizes: `16` (inline/table), `20` (buttons,
  nav), `24` (page headers, empty states), `32+` (illustrative, with `--muted-foreground`).
  Icon-only buttons **must** have `aria-label` (§15).
- **Logo:** wordmark in Space Grotesk 700 + a small ember-gold pixel glyph (SVG). Mono
  versions: gold on ink, ink on paper. Minimum height 24px.
- **Product thumbnails:** 4:3, `object-cover`, `--radius-md`, subtle 1px hairline border;
  placeholder = `--surface-2` + centered pixel glyph (never a broken-image icon).
- **Hero imagery:** max 2 items, `--radius-lg`, no drop shadows on images in dark theme.
- **Avatars:** `rounded-full`, initials fallback on `--surface-3` with `--font-display`.
- **No stock photos of people at laptops.** Product imagery *is* the photography.

---

## 4. Buttons

Built with shadcn `Button` + `cva` variants. Every button: `font-medium`, min height by
size, `transition-colors`, visible focus ring (`ring-2 ring-ring ring-offset-2
ring-offset-background`), `active:scale-[0.98]` (150ms, disabled under reduced motion).

### 4.1 Variants

| Variant | Token recipe | Use |
|---|---|---|
| `default` (primary) | `bg-primary text-primary-foreground hover:bg-accent-600` (dark: `hover:brightness-110` + `shadow-glow`) | **one per view**: Buy, Pay, Publish, Approve |
| `secondary` | `bg-secondary text-secondary-foreground border border-border hover:bg-surface-3` | neutral emphasis: "Continue browsing", filters |
| `outline` | `border border-border bg-transparent hover:bg-accent` | secondary actions in cards/tables |
| `ghost` | `hover:bg-accent text-foreground` | toolbar, table row actions, sidebar |
| `destructive` | `bg-destructive text-destructive-foreground hover:opacity-90` | delete, reject, remove — **always behind a confirm dialog** |
| `link` | `text-brand-text underline-offset-4 hover:underline` | inline actions |
| `brand-ghost` | `text-brand-text border border-primary/40 hover:bg-primary/10` | accent-tinted emphasis (e.g. "New product", AI actions) |

### 4.2 Sizes

| Size | Height | Padding | Text | Icon |
|---|---|---|---|---|
| `xs` | 28px | `px-2.5` | 12px | 14px |
| `sm` | 32px | `px-3` | 13px | 16px |
| `default` | 40px | `px-4` | 14px | 18px |
| `lg` | 48px | `px-6` | 16px | 20px |
| `icon` | 36/40px | `px-0` | — | 18–20px |

### 4.3 States & rules

- `disabled` → `opacity-50 pointer-events-none`; never remove focusability of loading buttons
  — instead swap label for a `Spinner` + keep width stable (`min-w` = resting width).
- `loading` → spinner + same label ("Saving…" / "Paying…"), `aria-busy="true"`.
- Full-width only in: mobile sheets, checkout/pay, auth forms.
- **CTA hierarchy per screen:** one `default`, any number of `outline`/`ghost`. Two primary
  buttons side by side = bug.
- Sellers/admins never see purchase CTAs at all (plan §7.4) — hiding beats disabling here.

---

## 5. Cards

Shared card frame (`Card` from shadcn):

```
bg-card border border-border rounded-[--radius-md]
hover: shadow-md + translate-y-[-2px] (150ms)   ← only for interactive cards
```

Static panels (stats, dialogs' content) **don't lift on hover**. Premium treatment:
`border-primary/10` on featured/elevated cards (per plan §14) — a 1px gold hairline at 10%
alpha, never a glow border.

### 5.1 Card catalogue

| Card | Anatomy | Notes |
|---|---|---|
| **ProductCard** (`product/product-card.tsx`) | 4:3 image (badge slot top-left) → `p-4`: title (`h3` — always one level below the page's section heading —, 2-line clamp) → seller name (`body-sm`, muted) → footer row: `Price` (display font, 20px) + `RatingStars` (16px) → hover: image scale 1.03 (400ms), lift, reveal **one** action (heart or Add-to-cart) | fixed footer alignment across grid rows; whole card is one `<Link>` — nested buttons use `e.preventDefault()` |
| **StatCard** (`dashboard/stat-card.tsx`) | `label` eyebrow → big number (`font-display` 30px, `tabular-nums`) → delta chip (success/destructive, arrow icon) → optional sparkline | dashboard only; 2-up mobile, 4-up desktop |
| **ReviewCard** | avatar + name + `RatingStars` + date (`caption`) → body text | no hover lift |
| **FeatureCard** (home) | icon in 40px `--surface-3` square → `h3` → `body-sm` muted | editorial home sections |
| **SellerCard** | logo/avatar → store name → stats row (product count) | used on home + seller strip |
| **ChartCard** (`dashboard/chart-card.tsx`) | `h4` title + optional segmented control → chart area min-h-[280px] → `caption` source note | recharts, themed with tokens only |
| **Dialog/confirm** | `h4` title → `body-sm` message → action row right-aligned (cancel `outline`, confirm `destructive` or `default`) | reason-required variants add `Textarea` + counter (5–500) |

### 5.2 Grid density

`ProductGrid`: 1-up at `sm`, 2-up at `md`, 3-up at `lg`, 4-up at `xl`; `gap-6`;
dashboard card grids use `gap-4`.

---

## 6. Forms

### 6.1 Field anatomy (top → bottom)

1. **Label** — 14px/500, `mb-1.5`; required → trailing `*` in `--destructive` + `sr-only`
   "(required)"
2. **Control** — input `h-11` (44px, comfortable touch), `px-3.5`, `text-sm`,
   `bg-input border border-border rounded-[--radius-sm]`, placeholder `--muted-foreground`
3. **Help text** — 12px `--muted-foreground`
4. **Error** — 12px `--destructive`, icon `AlertCircle` 14px, **below the control**;
   control gets `aria-invalid` + `border-destructive`; focus ring switches to destructive

Never rely on a toast alone for validation errors; never clear the field on error.

### 6.2 Control inventory

| Control | Spec |
|---|---|
| `Input` | h-11 as above; `h-9` for table filters/inline (sm) |
| `Textarea` | min-h-32, same tokens; auto-grow ≤ 6 rows |
| `Select` (shadcn) | same as Input; used for sort, category, status filters |
| `Checkbox` / `Radio` | 18px, checked = `bg-primary border-primary` with ink check |
| `Switch` | `--primary` when on; settings only |
| `Slider` (price range) | track `--surface-3`, fill + thumb `--primary` |
| `SearchBar` | h-11, leading Search icon 18px, trailing `⌘K`/clear chip; focus: ring |
| `RatingInput` | 5 stars, hover preview, gold fill; keyboard arrows |
| `FileDropzone` | dashed `border-border`, `--radius-md`, drag-over → `border-primary/50 bg-primary/5`; shows file list with size + progress bar (`--primary` fill) + remove |
| `CouponField` | input + inline "Apply" `sm` button; success → green chip; failure → inline error |

### 6.3 Form patterns

- **Auth forms:** centred card (max-w 400px), `h3` title, `body-sm` subcopy, full-width
  primary, divider "or", Google button (`outline` + G icon), footer link. Fields h-11.
- **Long forms (product create/edit):** single column max-w-2xl, sections separated by
  hairline + `label` eyebrow (`01 — Basics`), sticky footer bar with Save (primary) +
  Cancel (ghost). Two columns only for short pairs (price + category).
- **Validation timing:** validate on blur; submit → zod errors map to fields; server 400 →
  map `errors[]` to fields, unknown → toast.
- Every mutating button is disabled while pending (double-submit guard, plan §13.3).

---

## 7. Tables (dashboard)

One implementation: `DataTable` + `PaginationBar` + `TableSkeleton` + `EmptyState`.

| Aspect | Spec |
|---|---|
| Header | `label` style (uppercase, 12/600), `bg-muted`, sticky under page header on scroll |
| Rows | h-12, `body-sm`, hairline `border-border` bottom; hover → `bg-accent`; `tabular-nums` for money/IDs, `font-mono` for orderNo/IDs |
| Cells | status → `StatusBadge`; actions → `ghost` icon buttons with `aria-label` + tooltip |
| Selection | checkbox column only where bulk actions exist (none initially — skip) |
| Empty | `EmptyState` inside the table frame (keeps header for context) |
| **Responsive** | < `md`: table renders as **stacked cards** — primary cell bold on top, remaining as `label: value` rows; actions become a kebab menu |
| Pagination | `PaginationBar`: page size fixed 12/20, prev/next + page numbers, "1–12 of 87" (`caption`), disabled states |
| Density | dashboard = compact (`p-3` cells); no zebra striping |

---

## 8. Badges & status

`Badge` + `StatusBadge` (`dashboard/status-badge.tsx`). Pill (`rounded-full`), 12px/500,
`px-2.5 py-0.5`, optional 12px dot/icon.

| Semantic | Token recipe | Instances |
|---|---|---|
| `neutral` | `bg-muted text-muted-foreground border border-border` | draft, inactive, guest |
| `success` | `bg-success/15 text-success border-success/25` | approved, active, paid, delivered |
| `warning` | `bg-warning/15 text-warning border-warning/25` | **pending, processing, awaiting review** |
| `destructive` | `bg-destructive/15 text-destructive border-destructive/25` | rejected, blocked, failed, refunded |
| `brand` | `bg-primary/15 text-[--brand-text] border-primary/30` | featured, new, role = seller |
| `outline` | `border border-border text-foreground` | categories, file types, tags |

**Rules:** status badges always show a **text label** (color alone never encodes state);
badge text is never truncated (tooltip only for long free text); role badges — buyer
`neutral`, seller `brand`, admin solid `bg-foreground text-background` (no rainbow).

---

## 9. Navigation

### 9.1 Public navbar (`layout/navbar.tsx`)

- Height 64px, `sticky top-0 z-40`, `bg-background/80 backdrop-blur-md`,
  bottom hairline `border-border`.
- Left: logo (24px) · Center (`lg+`): Home, Explore (`/products`), AI Discover,
  Sellers→`/#sellers` (home anchor — there is no `/sellers` list route,
  ROUTE_MAP §5) · Right: Search (icon → `/products` or inline field
  `lg+`), theme toggle, cart badge (`CartBadge`, hidden for seller/admin), user menu.
- **CTA:** "Sell" (`brand-ghost`) for buyers; "Seller Dashboard"/"Admin Dashboard"
  (secondary) for the respective roles — per nav matrix, `ROUTE_MAP.md` §10.
- < `lg`: hamburger → `Sheet` (full-height, left) with nav links, search, auth actions.
- Scroll behavior: after 8px scroll add `shadow-sm`; never hide-on-scroll (keeps cart
  reachable).

### 9.2 User menu (dropdown, w-56)

Avatar (28px) + name/email → items: Dashboard, Profile, role-specific dashboard entry,
Sign out (destructive text). Header block shows role badge (§8 rules). Guests: "Sign in" +
"Create account".

### 9.3 Dashboard sidebar (`dashboard/dashboard-sidebar.tsx`)

- `w-64`, `bg-card`, right hairline; ≥ `lg` persistent, below → `Sheet` from left (hamburger
  in dashboard header).
- Structure: logo + role badge → nav sections from `getNavSections(role)` (`lib/rbac.ts`) →
  bottom block: user card + Sign out.
- Nav item: h-9, `body-sm`, `px-3`, `rounded-[--radius-sm]`, icon 18px, gap-2.5;
  hover `bg-accent`; **active** = `bg-primary/10 text-[--brand-text]` + 2px gold bar on the
  left edge (`layoutId="nav-active"` for the sliding bar).
- Section titles: `label` style, `px-3 pt-5 pb-1.5`, muted.
- Same component for all three roles — only `nav-config.ts` data differs (§11).

### 9.4 Other navigation

- **Breadcrumbs** (dashboards > 1 level): 13px, muted separators `/`, current page
  `text-foreground`. Public pages don't use breadcrumbs.
- **Tabs** (shadcn): underline style, `label`-ish 13/600; active = ink text + 2px gold
  underline; used for dashboard sub-views (e.g. product edit sections, admin filters).
- **PaginationBar** — §7.
- **Footer** (public): 4 columns `lg`, stacked mobile; hairline top; ink-heavy with muted
  links; no accent except logo glyph.

---

## 10. States (every route, per plan §13.2)

| State | Component | Spec |
|---|---|---|
| Loading (page) | `loading.tsx` segment | skeleton shapes mirroring final layout (never spinners on page level) |
| Loading (list) | `SkeletonGrid` / `SkeletonTable` | `--surface-2` blocks, CSS shimmer only, same aspect/rows as real content → zero layout shift |
| Loading (action) | `Spinner` in button | 16px, `--primary` or currentColor |
| Empty | `EmptyState` | icon 32px muted → `h4` → `body-sm` explanation → one action button; centered, `py-14`, max-w-md |
| Error | `ErrorState` | destructive-tinted icon → `h4` ("Couldn't load…") → `body-sm` detail (only if actionable) → Retry (`secondary`) + Home (`ghost`); API error codes mapped per plan §13.1 |
| Not found | `not-found.tsx` | big display "404" in outline type, search field + home link; API 404s call `notFound()` |
| Unauthorized | `/unauthorized` | lock icon, "This section isn't for your account", role hint + Go to my dashboard |
| Rate-limited (AI) | inline banner | `warning` tint, countdown in mono, retry enabled at 0 |

Skeletons and real content must share identical geometry (documented in the acceptance
checklist, plan §19).

---

## 11. Dashboard layouts

### 11.1 Shell (all three roles)

```
┌──────────────────────────────────────────────┐
│ sidebar │ header (h-16: page title · search · theme · user) │
│  w-64   ├────────────────────────────────────┤
│         │ page header (h3 title + actions)    │
│         │ content (max-w-6xl, p-6, gap-4)     │
└──────────────────────────────────────────────┘
```

- Header stays identical across roles (title changes, not anatomy) — reinforces "same
  product, different jobs".
- Content max width `max-w-6xl`; wide tables may use full width.
- **Density is the only variable:** dashboards use `body-sm`, `p-4` cards, `gap-4`.

### 11.2 Page anatomy (every dashboard page)

1. **PageHeader** — `h3` title + `caption` subtitle (what/when) + right-aligned primary
   action (max 1). Optional breadcrumb above.
2. **Stat row** (overview pages) — 2-up mobile / 4-up `StatCard`s.
3. **Content block** — one `Card` or `DataTable` per section; sections separated by `gap-6`.
4. States per §10.

### 11.3 Role flavors (consistency with differentiation)

| | Buyer | Seller | Admin |
|---|---|---|---|
| Vibe | light, list-first, reassuring | numbers-forward (earnings), action-oriented | dense, table-first, authoritative |
| Signature surfaces | purchase history, downloads | earnings chart + product table | moderation tables + reason dialogs |
| Accent use | CTA + active nav | gold deltas on earnings figures | approval/reject actions (destructive prominent) |
| Role badge | `neutral` | `brand` | solid ink |

Shared pieces that must look **identical** in all three: PageHeader, StatCard, DataTable,
StatusBadge, dialogs, Empty/Error states, Profile page. The nav data and page content
change — the furniture never does.

### 11.4 Public ↔ dashboard consistency

Same tokens, same buttons, same type scale; the dashboard simply swaps the navbar shell for
the sidebar shell and raises density. A user should never feel they crossed into a
different product.

---

## 12. Responsive behavior

Breakpoints: Tailwind defaults — `sm 640` · `md 768` · `lg 1024` · `xl 1280` · `2xl 1536`.
Mobile-first; tested at **360 / 768 / 1280** (plan phase 3).

| Area | 360–639 | 640–767 | 768–1023 | 1024–1279 | ≥1280 |
|---|---|---|---|---|---|
| Product grid | 1-up | 2-up | 2-up | 3-up | 4-up |
| Navbar | hamburger Sheet | hamburger | condensed links | full links + search | full |
| Filters | "Filters" button → Sheet | same | collapsible rail | left rail (sticky) | left rail |
| Dashboard | header hamburger, sidebar Sheet | same | same | persistent sidebar w-64 | sidebar + wide content |
| Tables | stacked cards | stacked cards | table | table | table |
| Page padding | `px-4` | `px-6` | `px-6` | `px-8` | `px-8` |
| Hero type | display 40 | 40 | 48 | 60 | 60 |
| Checkout | single column, sticky bottom pay bar | single | single + summary rail | summary rail | rail |

Touch targets ≥ 44×44px on < `md`. Sheets/dialogs: full-width with `rounded-t-[--radius-xl]`
on mobile.

---

## 13. Animation

Spec'd in plan §15 (budget, techniques, guardrails) — component-level rules:

| Element | Motion | Duration |
|---|---|---|
| Button/chip hover & press | color + `scale(0.98)` | 150ms |
| Card hover lift | `translateY(-2px)` + shadow | 150ms |
| Dropdown/sheet | fade + 8px rise / slide-in | 250ms |
| Page section reveal | `whileInView` fade + 16px rise, once | 400ms |
| Grid stagger | 60ms per item, cap 12 (mobile) | 400ms |
| Cart badge count | `layoutId` number swap | 250ms |
| Success check | SVG path draw | 500ms (payment page only) |
| Skeleton shimmer | CSS only | 1.4s loop |

Global: `MotionConfig reducedMotion="user"`; only `opacity`/`transform` animated; content
never waits for animation.

---

## 14. Accessibility

- **Contrast:** all text ≥ WCAG AA (4.5:1 body, 3:1 large); tokens in §2.2 pre-verified —
  don't override with custom colors.
- **Focus:** always visible (`--ring`, 2px, 2px offset); never `outline: none` without a
  replacement; focus trapped in dialogs/sheets and restored on close.
- **Keyboard:** every action reachable; tables, menus, filters fully operable; `Esc` closes
  overlays; skip-to-content link (`sr-only` → visible on focus) in both shells.
- **Semantics:** one `h1` per page, landmark roles (`header/nav/main/aside/footer`), status
  via `aria-live="polite"` for toasts/async results, `aria-busy` on loading regions,
  `aria-current="page"` on active nav.
- **Icons:** decorative → `aria-hidden`; meaningful → `aria-label`.
- **Color:** never the only signal (badges have text, deltas have arrows, errors have icons).
- **Motion:** respects `prefers-reduced-motion` (§2.5 tokens are overridden globally).
- **Images:** meaningful `alt` ("Figma dashboard UI kit thumbnail"), decorative → `alt=""`.

---

## 15. Composition & conventions

1. **Token or variant — never ad-hoc values.** New visual value ⇒ new token in
   `globals.css` first. JSX may use only Tailwind utilities referencing tokens.
2. **`cva` for every multi-variant component** (buttons, badges, inputs); variants named by
   intent (`variant="destructive"`), not appearance (`variant="red"`).
3. **Composition over configuration:** pages assemble `Card`, `PageHeader`, `DataTable`,
   `EmptyState` — pages do not re-implement their internals.
4. **One primary action per view** (§4.3); destructive actions always confirmed (§5.1).
5. **Role-hiding, not role-disabling:** UI never renders affordances a role can't use
   (plan §7.4) — a seller sees no Buy button at all, with the explanatory hint instead.
6. **States are part of the component contract:** any component fetching data must render
   all applicable states from §10 — building it without states = incomplete.
7. **Copy:** sentence case everywhere (buttons, titles); uppercase only for `label` eyebrows
   and table headers; no exclamation marks; errors say what happened + what to do next.
8. **Numbers:** prices via `Price` component (currency + `tabular-nums`), tables use mono
   for IDs, dates as `12 Dec 2026` (`caption`, `datetime` attr).
9. **Toasts** (sonner): success auto-dismiss 3s; errors persist; max 3 stacked; never the
   only place a validation error appears.
10. **Dark mode is the signature theme** (default `dark`, `system` respected) — light theme
    must feel equally designed, not inverted.

---

## 16. Do & don't

| ✅ Do | ❌ Don't |
|---|---|
| Use `bg-primary` for the single main CTA | Put two gold buttons in one view |
| Let whitespace group content | Wrap every section in a bordered box |
| Use Space Grotesk for all headings | Use Inter for a heading "just this once" |
| Hairline `border-border` for structure | Use heavy shadows in dark theme |
| Show text + icon for status | Encode status with a bare colored dot |
| Skeleton with the final layout's geometry | Full-page spinner on route load |
| Hide unauthorized controls entirely | Render disabled purchase buttons for sellers |
| Keep `body-sm` density in dashboards | Copy public-page hero type into dashboards |
| Animate opacity/transform only | Animate width/height or scroll-jack |
| One gold accent per screen | Add a second "brand" hue for variety |

---

## 17. Review checklist (use before merging any UI PR)

- [ ] Only semantic tokens used; no raw hex / arbitrary px in JSX
- [ ] Fonts: headings = Space Grotesk, body = Inter, data = JetBrains Mono
- [ ] Exactly one primary button in the viewport; destructive actions confirmed
- [ ] All four states present (loading / error / empty / not-found) and geometry-matched
- [ ] Responsive at 360 / 768 / 1280; touch targets ≥44px on mobile
- [ ] Focus visible, overlays keyboard-operable, one `h1`, aria labels on icon buttons
- [ ] Reduced-motion respected; animation ≤400ms, transform/opacity only
- [ ] Role rules hold: no purchase affordances for seller/admin; nav matches `getNavSections`
- [ ] Same components as elsewhere (no local re-implementation of cards/tables/badges)
- [ ] Copy: sentence case, no exclamation marks, errors actionable

---

## 18. Relation to other documents

- [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) — §14 tokens/theming, §15 motion
  budget, §13 states/errors (this doc is the visual spec for both).
- [`ROUTE_MAP.md`](./ROUTE_MAP.md) — where each component renders; §10 nav matrix governs
  who sees which navigation.
- [`OPEN_QUESTIONS.md`](./OPEN_QUESTIONS.md) — Q4 may add coupon UI (uses §6 tokens).
- Component file locations: `src/components/**` tree in plan §4 — every component named in
  this document already has a planned file.
