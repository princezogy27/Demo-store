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
   Fill in your Supabase URL and keys. `PAYSTACK_SECRET_KEY` and `VITE_PAYSTACK_PUBLIC_KEY` are optional. Without them, checkout runs in demo mode.

4. Create the owner account. Sign up in the app with `admin@eskimi.ng`. That account is given the admin role on first sign-in.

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

## Deployment

The project is configured for [Vercel](https://vercel.com). Import the repository, add the environment variables from `.env.example`, and deploy. Files in `api/` are deployed as serverless functions automatically.

## License

All rights reserved.
