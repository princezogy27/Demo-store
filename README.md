<div align="center">

# Eskimi Electronics

**A full-stack e-commerce platform for a Lagos electronics retailer.**

CCTV and security kits, inverters and solar power, cables and networking, TVs and audio, phone accessories, home appliances and laptops. Priced in Nigerian Naira (₦), built for the way people shop here: pay online, pay on delivery, or order on WhatsApp.

[![Live store](https://img.shields.io/badge/live-eskimi%20electronics-EA580C?style=for-the-badge&logo=vercel&logoColor=white)](https://eskimielectronics-3evwmi.freebuff.site)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](#tech-stack)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](#tech-stack)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite&logoColor=white)](#tech-stack)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](#tech-stack)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3FCF8E?style=flat-square&logo=supabase&logoColor=white)](#tech-stack)
[![Paystack](https://img.shields.io/badge/Paystack-payments-00C3F7?style=flat-square)](#tech-stack)

</div>

---

## Overview

Eskimi Electronics is a complete online store with a customer-facing shop and an owner dashboard, in one codebase.

- **Customers** browse a full catalogue, compare products, read reviews, pay with Paystack or on delivery, track orders, save a wishlist, and request reseller prices.
- **Staff and owners** manage products, stock, orders, coupons, hero slides, delivery fees, reviews and customers from `/admin`.
- **Security is enforced on the server.** The browser only holds the public Supabase anon key. Row Level Security (RLS) restricts it to the shop catalogue and the signed-in user's own rows. Every write goes through the serverless functions in `api/`, which hold the service role key.

## Features

### Storefront

- Home page with hero carousel, featured products, hot deals and new arrivals
- Shop with category and brand filters, sorting, grid and list views, and pagination
- Product pages with image gallery, specifications, warranty, reviews and delivery estimates by state
- Persistent cart with coupon codes, guest checkout and server-side price calculation
- Checkout with Paystack (card, USSD, bank transfer), Pay on Delivery, or WhatsApp
- Order tracking by order number and phone number
- Customer accounts: order history, wishlist, saved addresses, reseller requests
- Product comparison (up to 3), wholesale quote and installation booking forms

### Admin dashboard (`/admin`)

- **Products**: create, edit, delete, image upload, stock, wholesale pricing, CSV export
- **Orders**: status and payment updates, notes, printable invoices
- **Promotions**: coupons, hero slides, review moderation
- **Delivery fees** per state, reseller approval, quotes and newsletter signups
- **Store settings** (owner only)

## Tech stack

| Layer     | Technology |
|-----------|------------|
| Frontend  | React 19, TypeScript, Vite, Tailwind CSS 4, React Router 7 |
| Backend   | Vercel serverless functions (`api/`) |
| Database  | Supabase (PostgreSQL), Supabase Auth, Supabase Storage |
| Payments  | Paystack (card, USSD, bank transfer), Pay on Delivery, WhatsApp orders |

## Architecture

```
Browser (React + TypeScript)
   |
   |-- reads catalogue + own rows via Supabase anon key (protected by RLS)
   |
   '-- writes via /api/* (Vercel serverless functions)
            |
            |-- verify the user's token (api/auth.js)
            |-- use SUPABASE_SERVICE_ROLE_KEY on the server
            |-- call Paystack from the server for payment start and verify
            v
        Supabase (Postgres + RLS + atomic stock functions)
```

- **Prices and totals are calculated on the server.** The browser cannot set the amount paid.
- **Stock uses database functions** (`decrement_stock`, `increment_stock`) so two orders at once can never oversell the same unit.
- **Payments are verified against the order.** An order is marked paid only after Paystack confirms the amount matches the order total.

## Getting started

### Prerequisites

- Node.js 20+
- A [Supabase](https://supabase.com) project
- (Optional) a [Paystack](https://paystack.com) account for live payments

### Setup

1. **Clone and install**
   ```bash
   git clone https://github.com/princezogy27/Demo-store.git
   cd Demo-store
   npm install
   ```

2. **Create the database.** Open the Supabase SQL Editor and run the files in `supabase/` in order (see [`supabase/README.md`](supabase/README.md)):
   1. `seed.sql`: tables, storage bucket, Row Level Security policies and stock functions.
   2. `seed-catalogue.sql`: demo categories, brands and 10 demo products.

   On an existing database, run `supabase/migrations/20261220_security.sql` instead of `seed.sql`. It adds the security rules without deleting data. Never run the catalogue file on live data.

3. **Configure environment variables**
   ```bash
   cp .env.example .env.local
   ```
   Fill in your Supabase URL and keys. `PAYSTACK_SECRET_KEY` is optional. Without it, card payments stay off: orders save as unpaid and the customer sees that payment is not available. The app never marks an order as paid without a real Paystack check.

4. **Create the owner account.** Sign up in the app with `admin@eskimi.ng`. That account becomes the owner on first sign-in. No other account can give itself an admin role.

5. **Start the dev server**
   ```bash
   npm run dev
   ```

## Environment variables

| Variable | Where | Purpose |
|----------|-------|---------|
| `VITE_SUPABASE_URL` | Browser | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Browser | Public anon key (safe to expose; RLS protects data) |
| `NEXT_PUBLIC_SUPABASE_URL` | Server (and browser fallback) | Supabase project URL for the functions |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only, secret | Lets the functions read and write all tables |
| `PAYSTACK_SECRET_KEY` | Server only, secret | Enables live Paystack payments and verification |
| `VITE_PAYSTACK_PUBLIC_KEY` | Browser | Paystack public key for the payment page |

Never expose `SUPABASE_SERVICE_ROLE_KEY` or `PAYSTACK_SECRET_KEY` in the browser, and never commit them.

## Security model

- **Row Level Security** is on for every table. The anon key can read only the shop catalogue and the signed-in user's own rows.
- **Admin role** comes from the `profiles` table and is read on the server. The client cannot set a role. To make someone staff or admin, the owner changes the role in Admin -> Customers.
- **Orders**: listing by email needs a signed-in user (own orders only). Tracking by order number always needs the phone number, unless the signed-in owner or an admin asks.
- **Uploads**: image uploads need an admin session, allow image types only, and are capped at 5 MB.
- **Paystack**: the payment amount comes from the order on the server. Verification checks the Paystack transaction amount against the order total before marking an order paid.
- **Reviews**: the verified-buyer badge is set on the server from the signed-in user's own paid orders.

## Project structure

```
api/                 Serverless functions (products, orders, paystack, profiles, reviews, upload, ...)
public/              Static assets, robots.txt, sitemap.xml
src/
  components/        Shared UI (Header, Footer, ProductCard)
  contexts/          Auth and store (cart, wishlist) state
  lib/               Typed API client, Supabase client, formatters
  pages/             Route components
  pages/admin/       Admin dashboard tabs (Overview, Products, Orders, Promotions, ...)
supabase/            Schema, security rules, seed data and migration
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |

## Deployment

The project is configured for [Vercel](https://vercel.com). Import the repository, add the environment variables from `.env.example`, and deploy. Files in `api/` deploy as serverless functions automatically.

## License

All rights reserved.
