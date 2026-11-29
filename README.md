# Farine & Co. — Bakery Store

Full MERN e-commerce store for an artisan bakery: customer storefront, accounts, checkout with delivery slots, order tracking, and a separate admin dashboard at `/admin`.

```
Bakery Store/            React 19 + Vite + Tailwind 4 + React Router 7 + TanStack Query
└── bakery-backend/      Express 5 + Mongoose 9 + Zod + JWT
```

## Quick start

```bash
# 1. API with a throw-away in-memory database and demo data (no setup needed)
cd bakery-backend && npm install && npm run demo
#    Admin:    admin@demo.test / demo-admin-123
#    Customer: jane@demo.test  / demo-user-123

# 2. Frontend (new terminal)
cd .. && npm install && npm run dev      # http://localhost:5173  ·  admin: /admin
```

To run against your real MongoDB: copy `bakery-backend/.env.example` to `.env`, fill it in, then `npm run dev` in `bakery-backend`.

## Backend scripts

| Command | What it does |
|---|---|
| `npm run dev` / `npm start` | Start the API (creates the first admin from `ADMIN_EMAIL`/`ADMIN_PASSWORD` if none exists) |
| `npm run demo` | In-memory DB with 11 products, 60 historic orders, reviews, coupons |
| `npm run seed` | Add demo products/categories/coupons that are missing (keeps existing data). `-- --reset` wipes first |
| `npm run create-admin -- you@mail.com "Passw0rd!" [admin\|staff]` | Create or promote a dashboard account |
| `npm test` | 18 integration tests (auth, pricing, stock, coupons, permissions) |

## Features

**Storefront** — home, shop with URL-based filters (category, search, price, dietary, in stock, sort, pagination), product pages with gallery, ingredients, allergens, reviews and related items, slide-out cart, wishlist, guest or account checkout, delivery or pickup, date + time-slot picker with same-day cutoff, coupons, order confirmation, public order tracking, contact form, FAQ, legal pages, 404.

**Accounts** — register/login, forgot/reset password (email link), profile, change password, sign out all devices, saved addresses, order history with live status timeline, cancel and re-order.

**Admin (`/admin`)** — dashboard (revenue/orders/AOV/new customers vs previous period, revenue chart, status breakdown, best sellers, low stock, recent orders), live new-order alerts, orders (filter, search, delivery-day view, one-click next step, status flow, payment status, internal notes, printable packing slip, CSV export), products (create/edit, image upload, gallery, quick stock +/−, feature/hide), categories, coupons (percent/fixed, minimum, cap, total and per-customer limits, schedule), customers (stats, history, roles, disable), reviews moderation, staff roster, contact inbox, store settings (delivery fee, free threshold, slots, cutoff, pause orders, announcement bar), newsletter export.

Roles: **admin** (everything) and **staff** (orders, products, reviews, messages — no settings, coupons, deletes or role changes).

## Reliability & security

- Prices, delivery fees and discounts are computed **on the server**; the client only sends product IDs and quantities.
- Stock is reserved atomically — two customers can't buy the last loaf; cancelling restores stock and coupon usage.
- Orders follow an enforced status flow (no un-cancelling), with full history of who changed what.
- Users can only read their own orders; admin API requires staff/admin role checked from the DB on every request.
- Password changes / disabling an account revoke all existing tokens.
- Zod validation on every input, NoSQL-operator stripping, Helmet, CORS allow-list, rate limits on auth/orders/forms, upload type + size limits, CSV-injection-safe exports, generic errors in production, graceful shutdown, `/api/health`.

## Deploying

**Backend (Render):** root `bakery-backend`, start `npm start`, env vars from `.env.example`. Set `NODE_ENV=production`, a 32+ char `JWT_SECRET`, `CLIENT_URLS` and `PUBLIC_CLIENT_URL` to your Vercel URL. Configure Cloudinary for uploads (local `./uploads` is not persistent on Render) and SMTP for emails (otherwise they're only logged).

**Frontend (Vercel):** set `VITE_API_URL` to the Render URL. `vercel.json` handles SPA routing so refreshing `/shop` or `/admin/orders` works.

## Not included yet

Online card payments (Payme/Click/Stripe need merchant credentials) — payment is collected on delivery and marked paid in the admin.
