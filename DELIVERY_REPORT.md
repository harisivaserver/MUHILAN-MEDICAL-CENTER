# MUHILAN MEDICAL CENTER — Delivery Report

## 1. Executive summary

A complete FastAPI + Supabase backend was built and wired into the existing static storefront without rebuilding or redesigning it. The catalogue remains the same 12 categories / 95 products, now seeded into PostgreSQL with a safety gate: nothing is purchasable until a pharmacist/admin verifies and activates it. Authentication, RBAC, cart, prescriptions, orders, payments, profiles, addresses, wishlist and admin APIs are implemented, documented in Swagger/ReDoc, and covered by 25 automated tests using mocked external services.

**No live Supabase, Storage, database or payment gateway tests were run because no real credentials were supplied.** Items requiring user action are listed in section 16.

## 2. Existing project inspection

See `INSPECTION_REPORT.md`. Key findings: 20 HTML pages, 4 CSS files, 7 original JS files, 95 catalogue products, 12 categories, and localStorage-based auth/cart/wishlist/orders. Fake demo payment states and a hardcoded UPI ID were present and have been removed.

## 3. Architecture

- **Frontend**: unchanged markup/styles. `js/config.js` supplies a public API base URL; `js/api.js` fetches DB rows, fills the existing globals, and patches cart/wishlist behaviour.
- **Backend**: `backend/main.py` defines CORS, exception handlers, `/docs`, `/redoc`, health endpoints and all routers under `/api`.
- **Services**: business logic isolated in `backend/app/services/`; schemas in `backend/app/schemas/`.
- **Data access**: Supabase Python SDK with service-role key for document operations; `psycopg2` + `SUPABASE_DB_URL` for the atomic order transaction.
- **Deployment**: root `vercel.json` serves static files and proxies `/api/*` to `api/index.py`; `backend/vercel.json` supports backend-only deployment.

## 4. Database schema

`backend/database/schema.sql` creates all 11 required tables: profiles, categories, products, product_details, addresses, prescriptions, orders, order_items, payments, wishlist and cart_items. Each has PK/FK constraints, checks and indexes; `orders.idempotency_key` is unique. Updated-at triggers are included. RLS is enabled on every table, with owner policies for customer data and staff policies for prescriptions/payments. A private `prescriptions` Storage bucket is created with a 5 MB limit and PDF/JPEG/PNG MIME whitelist.

`generate_seed.py` preserves every existing catalogue entry. `seed.sql` inserts 12 categories and 95 products with `sale_status = 'Pending Review'`. `activate_catalogue.sql` activates only verified `OTC`/`RX` rows and keeps `RESTRICTED` rows unsellable.

## 5. Authentication and RBAC

- Supabase Auth handles sign-up, sign-in, logout, reset emails and password updates.
- `JWT_SECRET` verification is local HS256 with audience `authenticated`; fallback validates tokens via Supabase Auth when no secret is present.
- `profiles.role` is authoritative. Roles: `customer`, `pharmacist`, `admin`.
- Request schemas use `extra="forbid"`, so a client cannot submit `role`, prices, stock or totals.
- New accounts are always created as `customer`; DB trigger also defaults to `customer`.
- Admin/pharmacist routes use explicit `require_admin` / `require_staff` dependencies.

## 6. Catalogue APIs

Implemented: `GET /api/products`, `/search`, `/featured`, `/filters`, `/slug/{slug}`, `/{id}`, `/{id}/details`; `GET /api/categories`, `/{id}/products`, `/{id}`; admin product/category create, update and delete. Public reads only return active products/categories. Responses are shaped to the existing `MMC_PRODUCTS` field names, so no renderer changes were needed.

## 7. Cart APIs

`GET /api/cart`, `POST /add`, `PUT /update/{id}`, `DELETE /remove/{id}`, `DELETE /clear`. Product identifiers and quantities are the only accepted client inputs. Names, prices, RX flags, stock and availability come from the database. Pending/inactive/restricted products are rejected. Quantity is bounded; delivery and totals use configurable env values. Guest cart data is merged into the server cart on sign-in.

## 8. Prescription APIs

`POST /upload` accepts multipart fields matching the existing form. Validation checks extension, declared MIME, magic bytes, empty files and size. WEBP is rejected. Files are stored in a private bucket under `<user-id>/<uuid>.<ext>`; reads use signed URLs and owner/staff scoping. Customer endpoints: `/my-prescriptions`, `/{id}`. Staff endpoints: `GET /api/admin/prescriptions`, `PUT /api/admin/prescriptions/{id}/review`. Self-review is forbidden; rejected reviews require a reason; final states cannot be overwritten.

## 9. Order APIs

`POST /api/orders/create`, `GET /my-orders`, `GET /{id}`, plus admin list/status update. The transaction locks product rows, verifies sale status and stock, recalculates every price, validates prescription approval for RX items, inserts order/items/payment rows, decrements stock conditionally, clears the cart and commits atomically. Idempotency keys are bound to user + cart signature; retries return the original order instead of duplicating it. Order responses map exactly to the localStorage shape consumed by `orders.html` and `order-confirmation.html`.

## 10. Payment APIs

- `GET /api/payments/config` exposes only the configured merchant UPI ID and capability flags — never secrets.
- COD: order/payment stay `Pending`; admin verifies collection.
- Direct UPI: configured merchant ID is displayed, a payment reference is generated, the customer submits a UTR, and status becomes `Pending Verification` only — never automatic `Paid`.
- Online gateway: order is created against the env-configured Razorpay-compatible API; verification checks HMAC signature, gateway status, order ID and amount; webhook signature is verified before any state change.
- Admin verification endpoint records reviewer ID and status.

## 11. Profile, address and wishlist APIs

`GET/PUT /api/users/profile` update only `full_name` and `phone`. Address and wishlist endpoints are strictly owner-scoped using the authenticated user ID, never a client-supplied user ID.

## 12. Admin APIs

`GET /api/admin/dashboard`, `/customers`, `/orders`, `/products`, `/prescriptions`, `/payments`; `PUT /orders/{id}/status`, `/payments/{id}/verify`, `/prescriptions/{id}/review`; product/category CRUD. Customer credentials are never returned. The original frontend has no admin page, so no admin UI was invented; Swagger provides full access to these endpoints.

## 13. Frontend integration

Every HTML page now loads `config.js` and `api.js` before the original scripts. A one-time DOMContentLoaded gate loads DB-backed catalogue data before existing renderers run. Login/register/forgot, account addresses/logout, prescription upload and checkout were rewired while keeping their IDs, markup, CSS and step flow. The hardcoded UPI ID and demo success strings are gone. Cart/wishlist retain localStorage guest fallbacks and sync to the backend once authenticated.

## 14. Security

- Secrets exist only in environment variables / `.env.example` placeholders.
- CORS origins come from `FRONTEND_URL`, with localhost defaults for development.
- Supabase service-role key is used only server-side; direct anon-key access is protected by RLS.
- Prescription files are private and accessed via signed URLs.
- Webhook and gateway verification use HMAC with constant-time comparison.
- No payment secret, DB password, JWT secret or service-role key is present in frontend code.

## 15. Verification performed

Command: `python -m pytest backend/tests -q`

Result: **25 passed, 1 non-failing Starlette/TestClient deprecation warning**.

Also verified: `node --check` on all frontend JS; FastAPI import; `/health`, `/docs`, `/redoc` and `/api/payments/config` return 200 via TestClient; seed generator produced 12 categories and 95 products. Tests cover envelope shape, docs, config secrecy, role escalation rejection, JWT rejection, DB-sourced roles, admin RBAC, active-product filtering, server-side cart prices, restricted-product rejection, delivery threshold config, WEBP rejection, PNG signature validation, prescription owner scoping, self-review prevention, UPI non-auto-paid status, webhook signature, order idempotency, order-not-found handling, joined address/profile order mapping, schema/RLS presence, seed preservation and frontend cleanup.

Not verified live: Supabase Auth sign-up/sign-in, real Storage upload/signed URLs, real PostgreSQL transaction, RLS behaviour under a live anon key, and real gateway/webhook flows.

## 16. Deployment, required user actions and limits

1. Copy `backend/.env.example` to `backend/.env` and supply real `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL`, `JWT_SECRET` and `FRONTEND_URL`.
2. Run `backend/database/schema.sql` in the Supabase SQL Editor.
3. Run `python backend/database/generate_seed.py`, then `backend/database/seed.sql`.
4. Verify clinical/product data, then run `backend/database/activate_catalogue.sql`. Until then the API returns no purchasable products; the bundled catalogue remains visible as a read-only fallback, but add-to-cart/order calls are rejected by the server.
5. Supply `MERCHANT_UPI_ID` to enable direct UPI; it is blank by design and no ID was invented.
6. Supply `PAYMENT_GATEWAY_KEY`, `PAYMENT_GATEWAY_SECRET` and `PAYMENT_WEBHOOK_SECRET` for online payments, and connect the gateway's hosted checkout client. The backend order/verification/webhook APIs are ready; a live card flow cannot be claimed without credentials.
7. Promote at least one verified account to `admin` and any dispensing account to `pharmacist` directly in `profiles` (never through the customer API).
8. Deploy with the root `vercel.json` and set the same environment variables in Vercel. For backend-only deployment, use `backend/vercel.json` and set `window.MMC_API_BASE_URL` in `js/config.js`.
9. Re-run live smoke tests after credentials are configured; then run `python -m pytest backend/tests -q` again to confirm no regressions.
