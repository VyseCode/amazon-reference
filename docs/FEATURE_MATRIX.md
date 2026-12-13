# Amazora — Feature Matrix

Fictional brand **Amazora** (independent reference implementation inspired by Amazon, not affiliated).
Port 4012 · DB `amazon_ref` · Next.js 16 + React 19 + Tailwind 4 + Mongoose 9 + Zod 4.

Tier 0 = core loop · Tier 1 = product completeness · Tier 2 = depth · Tier 3 = polish.
Status: ✅ verified · ◐ partial · ☐ planned.

## Core workflows (Tier 0/1)

| # | Feature | Actor | Workflow | Data/API | UI surface | Edge cases | Tier | Status |
|---|---|---|---|---|---|---|---|---|
| 1 | Register shopper/seller | guest | form → validate → hash → cookie | POST /api/auth/register | /account/register | dup email 409, weak pw 400 | 0 | ✅ |
| 2 | Login / logout | user | credentials → JWT httpOnly cookie | POST /api/auth/login, /logout | /account/login | wrong pw 401, tampered token 401 | 0 | ✅ |
| 3 | Session boot check | any | GET /me returns {user:null} 200 when anon | GET /api/auth/me | header account menu | never 401 on /me | 0 | ✅ |
| 4 | Home storefront | any | hero + department cards + deal rail + best sellers | GET /api/products?featured | / | empty catalog state | 0 | ✅ |
| 5 | Catalog browse by department | any | sub-nav → grid | GET /api/products?department | /s?department= | unknown dept → empty | 0 | ✅ |
| 6 | Search | any | query + filters + sort + pagination | GET /api/products?q&min&max&rating&brand&prime&sort&page | /s | q=".*" escaped, min 2 chars | 0 | ✅ |
| 7 | Product detail | any | gallery, variants, buy box, stock | GET /api/products/:id | /dp/:id | 404 unknown id | 0 | ✅ |
| 8 | Add to cart | user | variant+qty → server totals | POST /api/cart/items | buy box, header badge | out of stock 409, qty clamp | 0 | ✅ |
| 9 | Cart page | user | qty edit, remove, save-for-later, subtotal | GET/PATCH/DELETE /api/cart | /cart | empty cart state | 0 | ✅ |
| 10 | Checkout | user | address + payment (test card) → place order | POST /api/orders | /checkout | no address 400, declined test card 402 | 0 | ✅ |
| 11 | Order history + tracking | owner | list → detail with simulated tracking steps | GET /api/orders, /api/orders/:id | /orders, /orders/:id | other user's order → 404 | 0 | ✅ |
| 12 | Cancel order | owner | cancel before shipped → stock restored | POST /api/orders/:id/cancel | order detail | shipped → 409 | 1 | ✅ |
| 13 | Return request | owner | delivered → request return | POST /api/orders/:id/return | order detail | not delivered → 409 | 1 | ✅ |
| 14 | Reviews create/list | user | rating+title+body, helpful votes | POST/GET /api/reviews | product detail | dup review 409, rating 1-5 | 1 | ✅ |
| 15 | Rating breakdown bars | any | aggregate 5→1 stars | computed in product service | product detail | zero reviews | 1 | ✅ |
| 16 | Q&A | user | ask question, seller/seeded answer | POST/GET /api/questions | product detail | empty question 400 | 1 | ✅ |
| 17 | Wishlist | user | add/remove, move to cart | GET/POST/DELETE /api/wishlist | /wishlist, heart on cards | dup add idempotent | 1 | ✅ |
| 18 | Address book CRUD | user | add/edit/delete, default flag | /api/addresses | /account/addresses | delete default → promote next | 1 | ✅ |
| 19 | Payment methods (simulated) | user | add test card, last4 only stored | /api/payments | /account/payments | non-test card rejected 400 | 1 | ✅ |
| 20 | Deals page | any | deal-of-day countdown, claimed % bars | GET /api/deals | /deals | expired deal hidden | 1 | ✅ |

## Seller center (Tier 1/2)

| # | Feature | Actor | Workflow | Data/API | UI surface | Edge cases | Tier | Status |
|---|---|---|---|---|---|---|---|---|
| 21 | Seller dashboard | seller | stats: products, orders, revenue (sim) | GET /api/seller/orders + products | /seller | shopper → 403 | 1 | ✅ |
| 22 | List product | seller | form → create draft/active | POST /api/seller/products | /seller/products/new | shopper 403, price>0 | 1 | ✅ |
| 23 | Inventory edit | seller-owner | PATCH price/stock/title | PATCH /api/seller/products/:id | /seller/products | other seller → 404 | 1 | ✅ |
| 24 | Seller orders view | seller | orders containing own products | GET /api/seller/orders | /seller/orders | ownership-filtered | 1 | ✅ |
| 25 | Become a seller | shopper | upgrade account type | POST /api/seller/become | /seller (CTA) | already seller idempotent | 2 | ✅ |

## Creative enhancements (Tier 2/3) — beyond the reference

| # | Feature | Actor | Workflow | Data/API | UI surface | Edge cases | Tier | Status |
|---|---|---|---|---|---|---|---|---|
| 26 | Frequently-bought-together bundle builder | any | checkboxes → combined price, add all to cart | GET /api/products/:id/bundle | product detail | out-of-stock excluded | 2 | ✅ |
| 27 | Price-history sparkline | any | seeded 30-day history, SVG sparkline + low/high | GET /api/products/:id/price-history | product detail | single point → flat line | 2 | ✅ |
| 28 | Delivery-date estimator by ZIP | any | ZIP → fictional zone → date range | GET /api/delivery-estimate?zip | product detail + checkout | bad ZIP 400 | 2 | ✅ |
| 29 | Subscribe & Save (simulated) | user | opt-in 5–15% discount, frequency select | cart item flag, order line | product detail, cart, checkout | non-eligible product hidden | 2 | ✅ |
| 30 | Deal countdown + claimed-% bars | any | live countdown to midnight, progress bars | GET /api/deals | /deals, home rail | countdown hits 0 → resets next day | 2 | ✅ |
| 31 | Prime-simulated badge + free-shipping threshold bar | any | cart progress to $35 free shipping | computed server-side | cart, header | threshold met state | 3 | ✅ |
| 32 | Recently viewed rail | user | localStorage history on home | client only | home | empty → hidden | 3 | ✅ |
| 33 | Cart savings summary | user | list vs sale vs subscribe savings | server totals | cart/checkout | no savings → $0 line hidden | 3 | ✅ |

## Settings / account surfaces (Tier 1/2)

| # | Feature | Actor | Workflow | Data/API | UI surface | Edge cases | Tier | Status |
|---|---|---|---|---|---|---|---|---|
| 34 | Account hub | user | links to orders/addresses/payments/wishlist | GET /api/auth/me | /account | anon → login redirect | 1 | ✅ |
| 35 | Profile edit | user | name edit | PATCH /api/auth/me | /account/profile | empty name 400 | 2 | ✅ |
| 36 | Password change | user | current + new, rehash | POST /api/auth/change-password | /account/profile | wrong current 401 | 2 | ✅ |

## Platform polish (Tier 3)

| # | Feature | Actor | Workflow | Data/API | UI surface | Edge cases | Tier | Status |
|---|---|---|---|---|---|---|---|---|
| 37 | Central {error} envelope | any | all failures {ok:false,error:{code,message}} | lib/api.ts | toasts | no stack leakage | 3 | ✅ |
| 38 | Ownership-hiding 404s | user | other's order/address → 404 | services | — | existence never leaks | 3 | ✅ |
| 39 | Clamped pagination | any | page/limit clamped server-side | lib/pagination.ts | /s | limit=9999 → 48 max | 3 | ✅ |
| 40 | Integer-cents money | system | all prices *Cents ints, server totals | services | — | float never stored | 3 | ✅ |
| 41 | Idempotent seed (seedKey) | ops | seed twice = no-op | scripts/seed.ts | — | DB-name guard | 3 | ✅ |
| 42 | Health endpoint | ops | GET /api/health 200 + counts | /api/health | — | DB down → 503 | 3 | ✅ |
| 43 | Toasts + skeletons + empty states | any | every view has loading/empty/error | components/ui | all pages | — | 3 | ✅ |
| 44 | Keyboard/a11y basics | any | focus rings, labels, aria on icon buttons | components/ui | all | — | 3 | ✅ |
| 45 | Responsive layout | any | 375/768/1280 widths, no h-scroll | globals.css tokens | all | — | 3 | ✅ |
| 46 | Simulated-payment labeling | any | "Simulated — test cards only" badges | checkout/payments UI | checkout | — | 3 | ✅ |
