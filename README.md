# Eskimi Electronics

A full-stack e-commerce platform for a Lagos electronics retailer, covering CCTV kits, power and solar solutions, cables and networking, TVs and audio, phone accessories, home appliances and laptops. Prices are in Nigerian Naira (₦).

## Tech stack

| Layer    | Technology |
|----------|------------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router 7 |
| Backend  | Vercel serverless functions (`api/`) |
| Database | Supabase (PostgreSQL), Supabase Auth, Supabase Storage |
| Payments | Paystack (card, USSD, bank transfer), Pay on Delivery, WhatsApp orders |

## Features

**Storefront**
- Home page with hero carousel, featured, hot deal and new arrival sections
- Shop with category and brand filters, sorting, grid and list views, pagination
- Product pages with image gallery, specs, warranty info, reviews and delivery estimates by state
- Persistent cart with coupon codes, guest checkout and server-side price calculation
- Order tracking by order number and phone number
- Customer accounts: order history, wishlist, saved addresses, reseller requests
- Product comparison (up to 3), wholesale quotes and installation booking forms

**Admin dashboard (`/admin`)**
- Products: create, edit, delete, image upload, stock, wholesale pricing, CSV export
- Orders: status and payment updates, notes, printable invoices
- Promotions: coupons, hero slides, review moderation
- Delivery fees per state, reseller approval, quotes and newsletter signups
- Store settings (owner only)

## Project structure

```
api/             Serverless functions (products, orders, paystack, profiles, ...)
public/          Static assets
src/
  components/    Shared UI (Header, Footer, ProductCard)
  contexts/      Auth and store (cart, wishlist) state
  lib/           API client, Supabase client, formatters
  pages/         Route components
supabase/        Database schema and seed data
```

## Getting started

### Prerequisites
- Node.js 20+
- A [Supabase](https://supabase.com) project
- (Optional) a [Paystack](https://paystack.com) account for live payments

### Setup

1. Clone and install dependencies:
   ```bash
   git clone https://github.com/princezogy27/Demo-store.git
   cd Demo-store
   npm install
   ```

2. Create the database. Open the Supabase SQL Editor and run `supabase/seed.sql`. This creates the schema, the `eskimi-images` storage bucket and sample catalogue data.

3. Configure environment variables:
   ```bash
   cp .env.example .env.local
   ```
   Fill in your Supabase URL and keys. `PAYSTACK_SECRET_KEY` is optional. Without it, card payments stay off: the order is saved as unpaid and the customer sees that payment is not available. The app never marks an order as paid without a real Paystack check.

4. Create the owner account. Sign up in the app with `admin@eskimi.ng`. That account is given the admin role on first sign-in. No other account can give itself an admin role.

5. Start the dev server:
   ```bash
   npm run dev
   ```

### Scripts

| Command           | Description |
|-------------------|-------------|
| `npm run dev`     | Start the Vite dev server |
| `npm run build`   | Type-check and build for production |
| `npm run preview` | Preview the production build |
| `npm run lint`    | Run ESLint |

## Security and database setup

- **Row Level Security (RLS)** is on for every table. `supabase/seed.sql` creates the policies. The browser (anon key) can read only the shop catalogue and the signed-in user's own rows. All writes go through the `api/` functions, which use `SUPABASE_SERVICE_ROLE_KEY` on the server. Never expose that key in the browser or commit it.
- **Admin role**: the server reads the role from the `profiles` table. The client cannot set a role. To make someone staff or admin, the owner changes the role in Admin -> Customers.
- **Stock**: orders and admin stock changes use the `decrement_stock` and `increment_stock` database functions. Stock never goes below zero, even when two orders arrive at once.
- **Orders**: listing orders by email needs a signed-in user (own orders only). Tracking by order number always needs the phone number, unless the signed-in owner or an admin asks.
- **Uploads**: image uploads need an admin session, allow image types only, and are capped at 5 MB.
- **Paystack**: the payment amount is taken from the order on the server. Verification checks the Paystack transaction amount against the order total before an order is marked paid.
- **Reviews**: the verified-buyer badge is set on the server from the signed-in user's own paid orders.

### Server environment variables

| Variable | Where | Purpose |
|----------|-------|---------|
| `VITE_SUPABASE_URL` | Browser | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Browser | Public anon key (safe to expose; RLS protects data) |
| `NEXT_PUBLIC_SUPABASE_URL` | Server (and browser fallback) | Supabase project URL for the functions |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only, secret | Lets the functions read and write all tables |
| `PAYSTACK_SECRET_KEY` | Server only, secret | Enables live Paystack payments and verification |
| `VITE_PAYSTACK_PUBLIC_KEY` | Browser | Paystack public key, for the payment page |

## Deployment

The project is configured for [Vercel](https://vercel.com). Import the repository, add the environment variables from `.env.example`, and deploy. Files in `api/` are deployed as serverless functions automatically.

## License

All rights reserved.
