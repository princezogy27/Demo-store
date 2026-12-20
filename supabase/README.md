# Database files

Run in the Supabase SQL Editor, in this order, on a fresh project:

1. `seed.sql` - tables, storage bucket, Row Level Security policies and stock functions.
2. `seed-catalogue.sql` - demo categories, brands and 10 demo products.

On an existing database run `migrations/20261220_security.sql` instead of `seed.sql`; it adds the security rules without deleting data. Never run `seed-catalogue.sql` on live data (it clears tables first).
