# Amazora — Amazon-inspired reference clone

**Amazora** is an independent reference implementation inspired by Amazon's web storefront, built for learning. It is **not affiliated with or endorsed by Amazon**. All brand names, products, people, prices, and data are fictional; product imagery is CSS-gradient placeholders; payments, shipping, tracking, and Prime are simulated.

A deep, scalable e-commerce clone: dark-navy header with department search + cart, sub-nav, product grid, detail page with buy box, cart, checkout, orders with simulated tracking, wishlist, reviews/Q&A, and a seller center — all backed by a modular-monolith Next.js 16 + MongoDB architecture with server-side integer-cents totals.

## Features

### Storefront & catalog
- Home storefront: hero banner, shop-by-department cards (8 departments), best-sellers rail, today's-deals rail, recently-viewed rail (browser-local)
- Search & browse (`/s`): text search (regex-escaped, min 2 chars), department/brand/price-range/min-rating/Prime-simulated filters, 5 sort orders, clamped pagination
- Product detail (`/dp/:id`): gradient gallery + thumbnails, size/color variants, stock states, rating breakdown bars, buy box (Add to Cart / Buy Now), seller attribution
- Deals page (`/deals`): deal-of-the-day countdown timer and "% claimed" progress bars

### Cart & checkout
- Cart: add/update/remove, quantity stepper, save-for-later, server-computed subtotal, sale + Subscribe & Save savings breakdown, free-shipping threshold progress ($35 simulated)
- Checkout: address book selection, simulated test-card payment methods, order summary (8% demo tax), place order with server-side totals and stock decrement
- Orders: history list, detail with 4-step simulated tracking timeline, cancel before shipped (stock restored), return requests after delivery

### Reviews, Q&A, wishlist
- Reviews: create (one per user per product), star breakdown, helpful votes (idempotent per user), verified-purchase badges
- Q&A: ask questions, seeded seller answers, simulated-answer labeling
- Wishlist: heart toggle on cards, wishlist page with move-to-cart

### Accounts & seller center
- Auth: register/login/logout with bcryptjs (cost 12) + `jose` JWT in httpOnly cookie; shopper and seller account types; `GET /me` returns `{user:null}` 200 when anonymous
- Account hub: profile edit, password change, address book CRUD (default promotion), payment methods (test cards only, last-4 stored)
- Seller Center: become-a-seller upgrade, dashboard stats (products/orders/units/revenue simulated), list/edit/remove products, seller orders view (own line items only)

### Creative enhancements (beyond the reference product)
1. **Frequently-bought-together bundle builder** — on product detail, tick companion items to combine prices and add the whole bundle to cart in one action (`GET /api/products/:id/bundle`).
2. **Price-history sparkline** — seeded 30-day simulated price history rendered as an SVG sparkline with low/average/high/current stats (`GET /api/products/:id/price-history`).
3. **Delivery-date estimator by fictional ZIP zones** — ZIP prefix maps to one of 9 fictional zones with Prime-simulated vs standard windows, shown on product detail and checkout (`GET /api/delivery-estimate`).
4. **Subscribe & Save (simulated)** — eligible products offer 5–15% off with monthly/every-2/every-3-month frequencies; discounts apply in cart and order totals server-side.
5. **Deal-of-the-day countdown with claimed %** — live countdown on `/deals` plus claimed-progress bars on deal cards and the home rail.
6. **Prime-simulated badge + free-shipping progress bar** — cart shows progress toward the $35 free-shipping threshold; Prime-eligible items get faster fictional delivery windows.
7. **Recently viewed rail** — products you open are remembered in `localStorage` and surfaced on the home page.

## Scalability notes

- **Modular monolith**: thin route handlers (`app/api/**`) → services own business logic + authorization (`lib/services/*`) → Mongoose models (`src/models`). Routes never import models; UI never touches the DB.
- **Indexes match queries**: compound `{userId, createdAt}` for orders/addresses, `{productId, createdAt}` for reviews, text index for catalog search, `{department, priceCents}`, deal index, unique `{productId, userId}` reviews, unique wishlist pairs.
- **Lean + batched hydration**: `.lean()` + projections everywhere; cart/wishlist hydrate products with one `$in` query + `Map` lookup (≤3 queries per list request). No `.populate()` on hot paths.
- **Clamped pagination**: `page` clamped 1–10000, `limit` clamped 1–48 server-side on every list endpoint.
- **Stateless auth**: JWT in httpOnly cookie; no server-side session store. Ownership-hiding 404s (other users' orders/addresses/products return 404, never 403).
- **Integer-cents money**: all prices/totals are integer `*Cents`; totals recomputed server-side from DB prices at checkout; stock decremented atomically with `$inc`.
- **Adapter seams**: payments behind `lib/adapters/payment.ts` (`SimulatedPaymentAdapter`); events behind `lib/events.ts#publish` (logged no-op, ready for SSE/workers). Swap adapters without touching services/routes.
- **Idempotent seeding**: every seeded doc carries a unique `seedKey` upserted with `$setOnInsert`; running `npm run seed` twice is a no-op. Seed refuses non-`*_ref` databases.
- **Central error envelope**: `{ ok: false, error: { code, message } }` for every failure; Mongoose 11000 → 409, CastError → 400, DB down → 503. No stack/secret leakage.
- **Production changes**: real payment/email adapters, object storage for images, rate limiting, cursor pagination for feeds, Atlas/sharding via `lib/db.ts` only.

## Setup

Prerequisites: Node 20+, local MongoDB on `127.0.0.1:27017`.

```bash
npm install
cp .env.example .env.local   # then set a real JWT_SECRET (≥32 chars)
npm run seed                 # idempotent; prints demo accounts + counts
npm run dev                  # http://127.0.0.1:4012
# or production:
npm run build && npm run start
```

## Environment

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `PORT` | no (default 4012) | `4012` | Server port (pinned in npm scripts) |
| `MONGODB_URI` | yes | `mongodb://127.0.0.1:27017/amazon_ref` | Mongo connection string (own `amazon_ref` DB) |
| `JWT_SECRET` | yes | `replace-with-at-least-32-random-characters` | HS256 signing secret for session cookies |

`.env.example` is committed; `.env.local` is git-ignored and never committed.

## Demo accounts

Password for all demo accounts: **`Demo1234!`** (bcrypt-hashed in DB).

| Email | Role | Try first |
|---|---|---|
| `shopper@amazora.demo` | Shopper (Prime-simulated member) | Cart has items; checkout with the seeded test card, then track/cancel the order |
| `seller@amazora.demo` | Seller ("Demo Seller Store") | Seller Center → list a product, edit stock, view seller orders |
| `user1@amazora.demo` … `user8@amazora.demo` | Shoppers | Review authors across the catalog |

Seeded counts: **10 users · 34 products · 104 reviews · 12 questions · 2 orders · 1 address · 1 payment method · 3 wishlist items · 1 cart**.

Test cards (simulated, labeled in UI): `4242 4242 4242 4242` (approves), `5555 5555 5555 5555` (approves), `4000 0000 0000 0002` (declines at checkout). Non-test numbers are rejected; only brand + last 4 are stored.

## Checks

```bash
npm run lint        # ESLint (Next core-web-vitals + TS)
npm run typecheck   # tsc --noEmit (strict)
npm test            # node:test unit tests (schemas, money, zones, pagination)
npm run build       # production build
npm run seed        # seed (record counts)
npm run seed        # again — counts must be identical (idempotence proof)
PORT=4012 npm run start &  npm run smoke   # 40-assertion HTTP matrix vs prod build
```

## API

All responses use `{ ok: true, data, meta? }` / `{ ok: false, error: { code, message } }`. Auth = `amazora_session` httpOnly cookie.

| Method | Path | Auth | Summary |
|---|---|---|---|
| GET | `/api/health` | – | Status + product/user/order counts |
| POST | `/api/auth/register` | – | Create shopper/seller, sets cookie (201) |
| POST | `/api/auth/login` | – | Login, sets cookie |
| POST | `/api/auth/logout` | – | Clears cookie |
| GET/PATCH/POST | `/api/auth/me` | cookie* | *GET returns `{user:null}` 200 anon; PATCH name; POST change password |
| GET | `/api/products` | – | Search/filter/sort/paginate (`q, department, brand, minCents, maxCents, minRating, prime, deal, featured, sort, page, limit`) |
| GET | `/api/products/:id` | – | Detail + rating breakdown |
| GET | `/api/products/:id/bundle` | – | Frequently-bought-together items + total |
| GET | `/api/products/:id/price-history` | – | 30-day history + low/high/avg |
| GET | `/api/deals` | – | Deals + countdown end time |
| GET | `/api/delivery-estimate?zip&prime` | – | Fictional-zone delivery window |
| GET/POST/DELETE | `/api/cart`, `/api/cart/items` | user | Cart view (server totals), add item, clear |
| PATCH/DELETE | `/api/cart/items/:itemId` | user | Qty/subscribe/save-for-later, remove |
| GET/POST | `/api/addresses` | user | List/create (default handling) |
| PATCH/DELETE | `/api/addresses/:id` | user | Update/delete (404 if not owner) |
| GET/POST | `/api/payments` | user | List/add simulated test card |
| DELETE | `/api/payments/:id` | user | Remove card |
| GET/POST | `/api/orders` | user | List orders / place order (server totals, simulated charge) |
| GET | `/api/orders/:id` | owner | Order + tracking steps (404 if not owner) |
| POST | `/api/orders/:id/cancel` | owner | Cancel while `placed` (409 after shipped) |
| POST | `/api/orders/:id/return` | owner | Request return when `delivered` |
| GET/POST | `/api/reviews` | GET –, POST user | List/create reviews (dup → 409) |
| POST | `/api/reviews/:id/helpful` | user | Mark helpful (once per user) |
| GET/POST | `/api/questions` | GET –, POST user | Q&A list/ask |
| GET/POST/DELETE | `/api/wishlist` | user | List/add/remove |
| POST | `/api/seller/become` | user | Upgrade to seller account |
| GET/POST | `/api/seller/products` | seller | List own / create product |
| PATCH/DELETE | `/api/seller/products/:id` | seller-owner | Edit / deactivate (404 if not owner) |
| GET | `/api/seller/orders` | seller | Orders containing own items + stats |

Error codes: 400 validation · 401 unauthenticated · 402 payment declined (simulated) · 403 visible-but-forbidden (e.g. shopper hitting seller APIs) · 404 not found or ownership-hidden · 409 conflict · 503 DB unavailable.

## Simulation boundary

- **Real**: auth (bcrypt + JWT), authorization/ownership hiding, catalog search/filter/sort/pagination, cart/order totals in integer cents, stock decrement/restore, review helpful idempotence, address/payment CRUD, seller ownership scoping, idempotent seeding.
- **Simulated** (labeled in UI with SIMULATED badges): payments (test cards only, deterministic approve/decline, auth codes like `SIM-4242-12345`), shipping/tracking (4-step timeline, no carrier), delivery dates (fictional ZIP zones), Prime (badge + faster windows), Subscribe & Save billing (discount applied, no recurring charges), seller marketplace fees/payouts, Q&A seller answers, deal countdowns/claimed %.
- **Seams**: `lib/adapters/payment.ts` (charge), `lib/events.ts` (domain events), `lib/delivery.ts` (zones). Real adapters drop in without touching routes/services.

## Known limitations

- Product imagery is gradient placeholders with initials — no photo pipeline or object storage.
- Order status never advances on its own (no background worker); seeded orders show shipped/delivered states, new orders stay `placed` until cancelled/returned.
- No email/password-reset flow; password change requires the current password while signed in.
- Search is regex/text-index based over ≤100-char queries — no relevance ranking, synonyms, or typo tolerance.
- Cart is per-account (no guest cart merge); wishlist heart state on cards is local until toggled.
- No rate limiting on auth/search endpoints; no CSRF tokens (SameSite=Lax cookie mitigates).
- Recently-viewed rail is browser-local (`localStorage`), not synced across devices.
- Taxes are a flat 8% demo rate; shipping is free ≥ $35 else $5.99 (simulated).
