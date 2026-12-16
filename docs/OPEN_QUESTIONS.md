# Open questions for the backend

Saved from [`IMPLEMENTATION_PLAN.md` §21](./IMPLEMENTATION_PLAN.md) — **nothing here blocks
Phase 0–4**; each question already has a safe default baked into the plan. Resolve these
before Phase 5 (payments, AI, uploads, seller orders).

Status legend: ⬜ open · ✅ resolved · ❌ declined

---

## Resolved

| # | Question | Resolution | Status |
|---|---|---|---|
| Q1 | Do sellers share buyer purchase permissions? Contract §3.1 says "everything buyer can", but `/api/orders/*`, `/api/downloads/*`, `/api/reviews/*` and `/api/users/me/wishlist` are all gated `requireRole('buyer')`. | **Sellers cannot purchase.** Role gates are exact-match; the capability model in `IMPLEMENTATION_PLAN.md` §7.4 is authoritative. → **Action for the backend:** correct the §3.1 prose in `API_CONTRACT.md` (the middleware behaviour needs no change). | ✅ |
| Q3 | Is `fullDescription` HTML or Markdown? | **Markdown**, rendered through a sanitizing pipeline. | ✅ |

---

## Still open

| # | Question | Default until answered | Blocks | Status |
|---|---|---|---|---|
| Q2 | Exact Stripe return URLs and query param name (`session_id` vs `sessionId`), and how the backend derives them (env `CLIENT_URL` vs request header)? | Routes `/checkout/success`, `/checkout/cancel`; accept **both** param names | Phase 5 (checkout) | ⬜ |
| Q4 | Which optional features are enabled (coupons, wishlist, comparison, product versions)? | Build wishlist + comparison; coupons behind a feature flag; versions in the seller edit form | Phase 6 (buyer features) | ⬜ |
| Q5 | How do preview deployments get CORS? | Dedicated preview API domain with `CLIENT_URL` covering it | Vercel preview deploys | ⬜ |
| Q6 | Does `GET /api/payments/status` send `Retry-After`? Is `data` always present on `AI_UPSTREAM_ERROR`? | Poll on a fixed 2.5s cadence; render fallback `data` only if present | Phase 5 / Phase 10 (AI) | ⬜ |
| Q7 | Is imgbb (or another host) the expected image upload path for `thumbnail`/`previewImages`? | imgbb via `NEXT_PUBLIC_IMGBB_API_KEY` (cohort pattern D4) | Phase 4 (seller product form) | ⬜ |
| Q8 | "Manage seller orders" — are read-only sales views sufficient, or are seller-side order actions (cancel/refund/fulfil) expected? | **Read-only**: only `GET /api/seller/sales` exists; order status is webhook-only by design. New mutations would require backend endpoints. | Phase 7 (seller dashboard) | ⬜ |

---

## How to close these

1. Paste this file into the backend repo's issue tracker or send it to the backend owner.
2. When an answer arrives: update the matching row here (flip ✅ + record the answer), then
   update the referenced section in `IMPLEMENTATION_PLAN.md` and any affected rows in
   [`ROUTE_MAP.md`](./ROUTE_MAP.md).
3. Q2, Q6 and Q7 touch env vars — re-check `IMPLEMENTATION_PLAN.md` §16 if the answer
   changes one.
