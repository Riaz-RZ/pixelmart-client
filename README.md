# 🛍️ PixelMart Client

### Frontend for the PixelMart Digital Product Marketplace

PixelMart Client is the Next.js frontend of **PixelMart**, a multi-vendor digital
product marketplace (Assignment-10, CAT_0006). Buyers explore and purchase digital
goods, sellers manage products and earnings, and admins moderate the whole platform —
all with real data from the PixelMart API and **AI-powered product discovery**.

Built with **Next.js 16, React 19 and Tailwind CSS 4**, authentication is handled by
**Better Auth** (MongoDB adapter), which also issues the JWTs the API verifies.

---

## 🌐 Project Links

| Resource | Link |
|---|---|
| Live Frontend | [PixelMart](https://pixelmart-client-brown.vercel.app) |
| Live Backend API | [PixelMart Server](https://pixelmart-server-beta.vercel.app) |
| Frontend Repository | [pixelmart-client](https://github.com/Riaz-RZ/pixelmart-client) |
| Backend Repository | [pixelmart-server](https://github.com/Riaz-RZ/pixelmart-server) |

---

## ✨ Key Features

- **Auth & roles:** email sign-up/sign-in (password rules: ≥6 chars, 1 upper, 1 lower),
  Google sign-in, JWT minting for the API, role-aware guards — blocked accounts are
  signed out immediately with an explanation. The MongoDB connection behind Better Auth
  **self-heals after a failed cold start**, so a transient database blip never wedges
  a warm serverless instance.
- **Explore:** server-driven catalog with search, category/price/rating/software
  filters, four sort modes, pagination — plus featured/trending/recent sections and
  seller profiles.
- **AI Discover (`/discover`):** plain-language queries go to the Express backend,
  which ranks real catalog products with Gemini — with loading skeletons, an
  explanation line, an empty state, and a graceful **fallback banner** that renders
  keyword results when the AI provider is down.
- **Cart → checkout:** client-held cart, Stripe Checkout redirect, success/cancel
  pages with a payment status poller.
- **Buyer dashboard:** orders with detail pages, reviews, wishlist, become-a-seller
  application.
- **Seller dashboard:** product CRUD with ImgBB cover uploads, moderation status +
  rejection reasons, sales/earnings/stats charts, reviews.
- **Admin dashboard:** overview with user/seller/buyer counts, pending approvals,
  verified revenue, monthly revenue, registration and category-distribution charts;
  user role/block management (last-admin guard), seller-application review, product
  moderation with paginated lists, order/payment/review management, coupon CRUD.
- **Home:** hero search that pushes `/products?q=…`, a floating constellation of
  featured-product tiles behind the hero copy (decorative, lg+, reduced-motion
  aware), featured/trending/recent strips, featured creators, buyer reviews and
  trust sections — all server-rendered.
- **Optional features:** wishlist and platform coupons (both validated on the backend).
- **Polish:** design-system components, staggered motion (capped), toasts, skeleton
  and empty/error states on every surface.

---

## 🛠️ Technology Stack

| Layer | Choice |
|---|---|
| Framework | **Next.js 16** (App Router) + React 19 |
| Styling | Tailwind CSS 4, shadcn-style components (Radix primitives) |
| Server state | TanStack React Query |
| Client state | Zustand (cart) |
| Auth | **Better Auth** (`admin()` + `jwt()` plugins, MongoDB adapter) |
| Charts | Recharts |
| Motion | Framer Motion |
| API | `NEXT_PUBLIC_API_URL` → Express backend (Bearer JWT) |
| Deployment | Vercel |

---

## ⚙️ Installation & Setup

### Prerequisites

- [Node.js](https://nodejs.org/) ≥ 18
- The [pixelmart-server](https://github.com/Riaz-RZ/pixelmart-server) backend running
  (it provides the API; Better Auth here provides login + JWKS)
- MongoDB Atlas connection string (Better Auth stores users/sessions here)
- [ImgBB API key](https://api.imgbb.com/) for cover-image uploads

### 1. Clone & install

```bash
git clone https://github.com/Riaz-RZ/pixelmart-client.git
cd pixelmart-client
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env.local` and fill in the values:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend base URL (`http://localhost:5000` locally) |
| `NEXT_PUBLIC_SITE_URL` | This app's origin |
| `NEXT_PUBLIC_IMGBB_API_KEY` | Client-side image uploads (public by design) |
| `NEXT_PUBLIC_USE_MOCKS` | `1` = offline contract mocks, `0` = real API |
| `BETTER_AUTH_SECRET` | Better Auth signing secret (**secret**) |
| `BETTER_AUTH_URL` | This app's origin (auth base URL) |
| `DB_URI` · `DB_NAME` | MongoDB for Better Auth (**secret**) |
| `GOOGLE_CLIENT_ID` · `GOOGLE_CLIENT_SECRET` | Optional Google sign-in (**secret**) |

### 3. Run

```bash
npm run dev        # http://localhost:3000
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
npm run build      # production build
```

---

## 📁 Project Structure

```text
pixelmart-client/
├── src/
│   ├── app/                  # routes: (root) public pages, (auth), (dashboard), api/auth
│   ├── components/           # ui/, catalog/, product/, motion/, states/, dashboard/…
│   ├── lib/                  # api client, auth, queries (React Query hooks), mocks
│   ├── stores/               # Zustand (cart)
│   └── types/                # shared TypeScript models + API envelope types
├── .env.example              # environment template
└── vercel-less config        # zero-config Next.js on Vercel
```

Role-aware dashboards live under `src/app/(dashboard)/dashboard/` — `admin`, `seller`
and buyer sections are guarded by shared React guards, mirroring the API's
`verifyAdmin/verifySeller/verifyBuyer` middleware.

---

## 🔌 How it talks to the API

1. Better Auth issues a session cookie for the UI.
2. For API calls, `GET /api/auth/token` mints a short-lived JWT.
3. Every request sends `Authorization: Bearer <JWT>` to `NEXT_PUBLIC_API_URL`.
4. Responses follow the shared envelope `{ success, message, data }` /
   `{ success, message, code }` — one error map turns codes into friendly copy.
5. With `NEXT_PUBLIC_USE_MOCKS=1`, an in-repo contract mock serves the same envelopes
   (development without a backend); production keeps it `0`.

---

## 🚀 Deployment

The frontend deploys on **Vercel** (zero-config Next.js).

1. Import this repo in Vercel (framework preset: **Next.js**).
2. Set the environment variables above with **production values**:
   `NEXT_PUBLIC_API_URL` = live backend URL, `BETTER_AUTH_URL` /
   `NEXT_PUBLIC_SITE_URL` = live frontend URL, `NEXT_PUBLIC_USE_MOCKS=0`.
3. Deploy, then set the backend's `CLIENT_URL` to this exact origin (CORS).

---

## 🔗 Related Project

**PixelMart API** (Express + MongoDB):

[**PixelMart Server – GitHub Repository**](https://github.com/Riaz-RZ/pixelmart-server)

---

## 👨‍💻 Developer

**Riazul Islam**

Full Stack Developer in Learning

- GitHub: [@Riaz-RZ](https://github.com/Riaz-RZ)
- LinkedIn: [Riazul Islam](https://www.linkedin.com/in/riazul-islam89)

---

⭐ If you find this project interesting, feel free to explore the repository and share your feedback!

**Built with ❤️ for Digital Creators.**
