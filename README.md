<<<<<<< HEAD
# MUHILAN MEDICAL CENTER — Backend + Frontend Integration

This repository contains the original static pharmacy storefront plus a new Python FastAPI/Supabase backend. The visual frontend was not rebuilt; the backend feeds the existing renderers through a small API bridge.

## Contents

- `muhilan-medical-center/` — original HTML/CSS/JS storefront (unchanged layout/design)
- `backend/` — FastAPI application, services, schemas, SQL, seed generator, tests
- `api/index.py` — Vercel Python entrypoint for combined deployment
- `vercel.json` — combined static + API deployment config
- `INSPECTION_REPORT.md` — what was found in the original frontend
- `DELIVERY_REPORT.md` — 16-section implementation and verification report

## 1. Local setup

Python 3.12+ is the deployment target. The workspace's default interpreter is 3.11.9; the code is compatible with 3.11+ and was tested there.

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
copy backend\.env.example backend\.env
```

Fill `backend/.env` with real Supabase and (optionally) payment values. Never commit `.env`.

## 2. Database setup (Supabase SQL Editor)

1. Run `backend/database/schema.sql`.
   - Creates all 11 required tables plus an idempotency column on `orders`.
   - Enables RLS and creates owner/staff policies.
   - Creates the private `prescriptions` storage bucket.
2. Generate the seed from the untouched catalogue:
   ```powershell
   python backend/database/generate_seed.py
   ```
3. Run `backend/database/seed.sql`.
   - Preserves all 12 categories and 95 products already present in `js/products.js`.
   - **Every product starts as `Pending Review` and is not purchasable.**
4. After a pharmacist/admin verifies names, strengths, prices and manufacturer data, run `backend/database/activate_catalogue.sql`.
   - Activates only `OTC` and `RX` products.
   - Leaves `RESTRICTED` products non-purchasable.

This two-step activation is deliberate: catalogue presence is not treatment as approval for sale.

## 3. Run locally

```powershell
uvicorn main:app --app-dir backend --reload --port 8000
```

- Storefront: <http://localhost:8000/>
- Swagger: <http://localhost:8000/docs>
- ReDoc: <http://localhost:8000/redoc>
- Health: <http://localhost:8000/health>

When launched this way the API also serves the adjacent frontend folder as static files, so `js/api.js` can call same-origin `/api/*`.

## 4. API overview

All `/api` responses use `{"success": true, "message": "...", "data": ...}` unless noted. Errors use `{"success": false, "message": "...", "code": "...", "details": ...}`.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/me` |
| Catalogue | `GET /api/products`, `/api/products/search`, `/api/products/featured`, `/api/products/filters`, `/api/products/slug/{slug}`, `/api/products/{id}`, `/api/products/{id}/details` |
| Categories | `GET /api/categories`, `/api/categories/{id}/products`, `/api/categories/{id}` |
| Cart | `GET /api/cart`, `POST /api/cart/add`, `PUT /api/cart/update/{id}`, `DELETE /api/cart/remove/{id}`, `DELETE /api/cart/clear` |
| Prescriptions | `POST /api/prescriptions/upload`, `GET /api/prescriptions/my-prescriptions`, `GET /api/prescriptions/{id}` |
| Orders | `POST /api/orders/create`, `GET /api/orders/my-orders`, `GET /api/orders/{id}` |
| Payments | `GET /api/payments/config`, `POST /api/payments/create-order`, `POST /api/payments/verify`, `POST /api/payments/upi-reference`, `POST /api/payments/webhook` |
| Profile | `GET/PUT /api/users/profile` |
| Addresses | `GET/POST /api/addresses`, `PUT/DELETE /api/addresses/{id}` |
| Wishlist | `GET /api/wishlist`, `POST /api/wishlist/add`, `DELETE /api/wishlist/remove/{product_id}` |
| Admin | `GET /api/admin/dashboard`, `/customers`, `/orders`, `/products`, `/prescriptions`, `/payments`; `PUT /api/admin/orders/{id}/status`, `/payments/{id}/verify`, `/prescriptions/{id}/review`; product/category CRUD |
| Health | `GET /health`, `GET /api/health` |

### Authentication

- Sign in with Supabase Auth and send the returned access token as `Authorization: Bearer <token>`.
- With `JWT_SECRET` configured, tokens are verified locally (HS256). Otherwise they are validated against Supabase Auth `/auth/v1/user`.
- `profiles.role` is the only source of privilege. Client-supplied roles are rejected (`extra="forbid"`).
- Valid roles: `customer`, `pharmacist`, `admin`. New accounts always get `customer`.

### Prescription uploads

- `multipart/form-data` field names: `file`, `customerName`, `contactNumber`, `doctorName`, `requestedMedicine`, `instructions`.
- Only PDF/JPG/JPEG/PNG are accepted. WEBP is rejected even though the old frontend accepted it.
- Extension, declared MIME and magic bytes must agree; maximum size is 5 MB by default.
- Files go to a private Supabase Storage bucket and are exposed only through short-lived signed URLs.
- Pharmacists/admins review prescriptions; self-review is forbidden.

### Orders and payments

- `POST /api/orders/create` accepts only product IDs and quantities. Prices, stock, Rx checks and totals are recalculated server-side inside a PostgreSQL transaction.
- Stock rows are locked with `FOR UPDATE`; inventory is decremented atomically; idempotency keys prevent duplicate orders.
- `COD` stays `Pending` until an administrator records collection.
- Direct UPI stores the customer's UTR as `Pending Verification`; it never becomes `Paid` automatically.
- Online payment calls the configured Razorpay-compatible API, verifies signatures/webhooks server-side, and marks payment paid only after gateway confirmation.
- No hardcoded UPI ID or payment credential is present in the frontend or backend source.

### Frontend bridge

- `muhilan-medical-center/js/config.js` holds only a public API base URL (blank = same origin).
- `muhilan-medical-center/js/api.js` loads DB-backed products/categories into the existing `window.MMC_PRODUCTS` / `window.MMC_CATEGORIES` before the original renderers run.
- Guest cart/wishlist remain localStorage-backed and are merged to the server on sign-in.
- Checkout sends only product IDs and quantities; the confirmation page keeps its existing visual shape.

## 5. Vercel deployment

The root `vercel.json` deploys the frontend statically and routes `/api/*`, `/docs`, `/redoc`, `/openapi.json` and `/health` to `api/index.py`. Set these project environment variables in Vercel:

```text
SUPABASE_URL
SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
SUPABASE_DB_URL
JWT_SECRET
FRONTEND_URL=https://your-deployment.vercel.app
PRESCRIPTION_BUCKET=prescriptions
PAYMENT_GATEWAY_KEY
PAYMENT_GATEWAY_SECRET
PAYMENT_WEBHOOK_SECRET
MERCHANT_UPI_ID
```

For a backend-only deployment, deploy the `backend/` directory with `backend/vercel.json` and set `window.MMC_API_BASE_URL` in `js/config.js` to that API origin.

## 6. Tests

```powershell
python -m pytest backend/tests -q
```

Current result: **25 passed**. Supabase, PostgreSQL and payment gateways are mocked; live integrations require real credentials and are not claimed as tested.

## 7. Known limits requiring user input

- No real Supabase credentials were supplied, so live Auth/DB/Storage operations were not executed.
- `MERCHANT_UPI_ID` is blank by design; direct UPI is disabled until the administrator supplies the real ID.
- Online gateway credentials are absent; backend order/payment APIs are implemented, but a gateway-hosted checkout UI must be connected with the real key before customers can complete card payments.
- The original frontend has no admin page. Admin APIs and Swagger documentation are provided; no admin UI was invented, preserving the "do not rebuild frontend" constraint.
- All seeded products are intentionally `Pending Review` until verified and activated.
=======
# MUHILAN-MEDICAL-CENTER
MUHILAN MEDICAL CENTER is a full-stack online pharmacy platform featuring medicine categories, product details, prescription uploads, customer authentication, shopping cart, order management, and multiple payment options. Built with HTML, CSS, JavaScript, Python (FastAPI), and Supabase, with Vercel deployment.
>>>>>>> a2b35ae7a9fc194c66f7b87b2b0b9204d151e7fe
