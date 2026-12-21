# Existing Frontend Inspection Report

Scope: `D:\MUHIGLAN MEDICAL CENTER\muhilan-medical-center` before integration. No visual or structural rebuild was performed.

## 1. Project structure

| Type | Files | Notes |
| --- | --- | --- |
| HTML pages | 20 | `index`, `shop`, `categories`, `product-details`, `cart`, `checkout`, `order-confirmation`, `orders`, `wishlist`, `login`, `register`, `forgot-password`, `account`, `upload-prescription`, `about`, `contact`, `privacy-policy`, `refund-policy`, `terms`, `404` |
| CSS | 4 | `css/style.css`, `products.css`, `checkout.css`, `responsive.css` |
| Original JS | 7 | `main.js`, `products.js`, `search.js`, `cart.js`, `wishlist.js`, `checkout.js`, `validation.js` |
| Assets | `assets/images/*` | SVG placeholders and brand image; reused unchanged |
| Backend | Did not exist | New `backend/` tree added |

All pages loaded `js/products.js` and shared header/footer from `js/main.js`. Rendering was entirely synchronous from in-memory arrays and `localStorage`.

## 2. Pages and frontend functionality

| Page | Original behaviour | Backend integration |
| --- | --- | --- |
| `index.html` | Featured products, category tiles, health-condition grid from `MMC_PRODUCTS` / `MMC_CATEGORIES` | Rows now come from `/api/categories` and `/api/products`; render markup untouched |
| `shop.html` | Client-side search, category/type/condition/brand/dosage/RX/availability/price filters, sorting; no pagination UI | Same filters run over API-loaded rows; `/api/products`, `/api/products/filters` available for future server pagination |
| `categories.html` | Category cards | API-backed categories |
| `product-details.html` | Reads `?id=`, renders specifications and safety text | API product + details fields mapped to the exact existing field names |
| `cart.html` | `localStorage` cart, quantity stepper, Rx notice, totals (`≥₹499` free delivery) | Guest cart retained; authenticated cart synced to `/api/cart`; server totals/configurable threshold used |
| `checkout.html` | 4-step flow, COD / Online / Direct UPI, hardcoded `muhilanmeds@upi`, demo status strings | Same 4-step UI; order created via `/api/orders/create`; UPI ID from `/api/payments/config`; no fake success |
| `order-confirmation.html` | Reads `mmc_last_order_v1`; fixed visual layout | Backend order mapped to the same localStorage shape |
| `orders.html` | Reads `mmc_orders_v1` | Authenticated history loaded from `/api/orders/my-orders` |
| `wishlist.html` | `MMC_WISHLIST.toggle()` over product IDs | Authenticated wishlist synced to `/api/wishlist` |
| `login.html` | Fake login: accepted any email, matched `mmc_users_db_v1`, wrote `mmc_user_v1` | Calls `/api/auth/login`, stores bearer token, syncs cart/wishlist/orders/prescriptions/addresses |
| `register.html` | Fake registration: stored user without a password in `localStorage` | Calls `/api/auth/register`; no client-supplied role accepted |
| `forgot-password.html` | UI-only success message | Calls `/api/auth/forgot-password` |
| `account.html` | Logout, order/wishlist/prescription counts, address list and add/delete | Calls `/api/addresses`, `/api/auth/logout`; counts from backend records |
| `upload-prescription.html` | Frontend-only upload; accepted WEBP; fake `RX-<timestamp>` records | Calls `/api/prescriptions/upload`; WEBP rejected; signed URLs and real review statuses loaded |
| `about/contact/privacy/refund/terms/404` | Static content; contact form had no backend destination | Left visually and functionally unchanged (no contact API/table in requirements) |

## 3. JavaScript behaviour found

- `js/products.js`: 12 category objects and **95** product tuples (`med-*`, `prod-*`), mapped into `window.MMC_PRODUCTS` with fields `id`, `name`, `genericName`, `brandName`, `categoryId`, `price`, `mrp`, `rxStatus`, `stockQty`, `featured`, `uses`, `warnings`, etc. RX flags: `OTC`, `RX`, `RESTRICTED`.
- `js/main.js`: `MMC_STORAGE.KEYS` (`mmc_cart_v1`, `mmc_wishlist_v1`, `mmc_user_v1`, `mmc_users_db_v1`, `mmc_addresses_v1`, `mmc_orders_v1`, `mmc_prescriptions_v1`, `mmc_last_order_v1`); header/footer rendering; `mmcToast`; badge updates; header search.
- `js/search.js`: `MMC_CATALOGUE.renderProductCard()` and `initShopPage()`; DOM IDs `mmcShopGrid`, `shopSearchInput`, `filterCategory`, `filterShopType`, `filterCondition`, `filterBrand`, `filterDosage`, `filterRx`, `filterAvailability`, `filterMaxPrice`, `shopSortSelect`, `shopResultCount`, `resetFiltersBtn`.
- `js/cart.js`: `MMC_CART.getItems/saveItems/addItem/updateQty/removeItem/clear/getTotals/renderCartPage`; `mmcCartPageContainer`.
- `js/wishlist.js`: `MMC_WISHLIST.has/toggle/renderWishlistPage`; `mmcWishlistGrid`.
- `js/checkout.js`: step state, payment selection, totals rendering, fake status strings, localStorage order creation.
- `js/validation.js`: required-field and feedback helpers reused by all forms.

## 4. Forms and submissions

| Form | Original fields | Destination now |
| --- | --- | --- |
| Login | `loginEmail`, `loginPassword` | `POST /api/auth/login` |
| Register | `regName`, `regEmail`, `regPhone`, `regPassword`, `regConfirm`, `regTerms` | `POST /api/auth/register` |
| Forgot password | `fpEmail` | `POST /api/auth/forgot-password` |
| Address | `addrLabel`, `addrStreet`, `addrCity`, `addrState`, `addrPostal` | `POST /api/addresses`; delete via `DELETE /api/addresses/{id}` |
| Prescription upload | `rxFileInput`, `rxCustomerName`, `rxContactNumber`, `rxDoctorName`, `rxRequestedMed`, `rxInstructions` | `POST /api/prescriptions/upload` |
| Checkout | `coFullName`, `coEmail`, `coPhone`, saved address select, `coStreet`, `coCity`, `coState`, `coPostal`, `coNotes`, `coSelectedRxId`, UPI UTR | `POST /api/orders/create`; payment flow endpoints |
| Header/shop search | `mmcHeaderSearchInput`, `shopSearchInput`, filters | Local filtering over API-loaded catalogue; public search/filter APIs also provided |
| Contact page | name/email/message | No backend destination in requirements; left as-is |

## 5. Required backend surfaces identified

- Tables: `profiles`, `categories`, `products`, `product_details`, `addresses`, `prescriptions`, `orders`, `order_items`, `payments`, `wishlist`, `cart_items`.
- Auth/RBAC: Supabase Auth + `profiles.role`; no self-assigned privilege.
- Catalogue, cart, prescription, order, payment, profile/address/wishlist and admin APIs listed in `README.md`.
- Private Storage bucket for prescriptions; signed URLs; PDF/JPG/JPEG/PNG only.
- Transactional order creation with server-side prices, stock locking/decrement and idempotency.
- CORS, Swagger/ReDoc, standard JSON envelope, no secret exposure.

## 6. Files modified in the frontend

- All 20 HTML files: added `js/config.js` and `js/api.js` before `js/products.js` (script-order hook only).
- `login.html`, `register.html`, `forgot-password.html`: replaced fake auth handlers with API calls.
- `account.html`: logout and address add/delete now call the API.
- `upload-prescription.html`: removed WEBP, wired multipart upload and real status display.
- `checkout.html`: removed demo/placeholder payment text; added dynamic merchant UPI ID element.
- `js/checkout.js`: kept the same step UI; replaced demo order/payment logic with backend calls.
- `js/api.js`, `js/config.js`: new public bridge/config files.

No HTML component, stylesheet, image or product entry was deleted or redesigned. `js/products.js` remained byte-for-byte the seed source.

## 7. Files created in the backend

`backend/main.py`, `backend/app/**` (core, models, schemas, services, routes, utils), `backend/requirements.txt`, `backend/.env.example`, `backend/.gitignore`, `backend/vercel.json`, `backend/api/index.py`, `backend/database/schema.sql`, `backend/database/generate_seed.py`, `backend/database/seed.sql`, `backend/database/activate_catalogue.sql`, `backend/tests/**`, plus root `api/index.py`, `api/requirements.txt` and `vercel.json`.
