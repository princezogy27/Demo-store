-- Apply this file to an EXISTING Eskimi database to add Row Level Security and stock functions.
-- It keeps all current data. A fresh project can run supabase/seed.sql instead.

-- ============================================================
-- Row Level Security (RLS)
-- The browser only holds the public anon key. RLS makes sure that key
-- can only read the shop catalogue and a user's own rows. All writes
-- from the site go through the Vercel functions, which use the service
-- role key on the server (that key bypasses RLS).
-- ============================================================
alter table public.categories enable row level security;
alter table public.brands enable row level security;
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.hero_slides enable row level security;
alter table public.coupons enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.settings enable row level security;
alter table public.orders enable row level security;
alter table public.reviews enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.quote_requests enable row level security;
alter table public.stock_logs enable row level security;

-- Helper: is the signed-in user an admin, staff or owner?
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('admin','staff','owner')
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Drop old policies first so this file can be run again safely.
do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- Public catalogue: anyone may read, only admins may change it.
create policy "catalogue read categories" on public.categories for select using (true);
create policy "catalogue read brands" on public.brands for select using (true);
create policy "catalogue read products" on public.products for select using (true);
create policy "catalogue read hero" on public.hero_slides for select using (true);
create policy "catalogue read delivery" on public.delivery_zones for select using (true);
create policy "catalogue read settings" on public.settings for select using (true);

create policy "admin write categories" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin write brands" on public.brands for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin write products" on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin write hero" on public.hero_slides for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin write delivery" on public.delivery_zones for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin write settings" on public.settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin write coupons" on public.coupons for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Profiles: a user can read and update only their own row. Admins can read and change all.
create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "own profile insert" on public.profiles for insert to authenticated with check (id = auth.uid() and role = 'customer' and reseller_approved = false);
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
create policy "admin profile delete" on public.profiles for delete to authenticated using (public.is_admin());

-- Column grants: a signed-in user may only write these profile columns with the anon key.
-- Role and reseller_approved cannot be changed by the user; the server functions set those.
revoke insert, update, delete on public.profiles from authenticated, anon;
grant insert (id, email, name, phone, reseller_requested) on public.profiles to authenticated;
grant update (name, phone, reseller_requested) on public.profiles to authenticated;

-- Orders: a user can read only their own orders. Only admins can change them.
create policy "own orders read" on public.orders for select to authenticated
  using (user_id = auth.uid() or lower(email) = lower(coalesce(auth.jwt() ->> 'email','')) or public.is_admin());
create policy "admin orders write" on public.orders for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Reviews: everyone can read approved reviews. New reviews are added by the server function.
create policy "public read approved reviews" on public.reviews for select using (approved = true);
create policy "admin write reviews" on public.reviews for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Wishlists, quote requests and stock logs: admins only. The site uses the server functions for these.
create policy "admin write wishlist" on public.wishlist_items for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin read quotes" on public.quote_requests for select to authenticated using (public.is_admin());
create policy "admin update quotes" on public.quote_requests for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin read stock logs" on public.stock_logs for select to authenticated using (public.is_admin());

-- ============================================================
-- Stock functions
-- decrement_stock takes stock only when enough is left, in one statement,
-- so two orders at the same time can never oversell the same unit.
-- ============================================================
create or replace function public.decrement_stock(p_product_id int, p_qty int)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  new_stock int;
begin
  if p_qty is null or p_qty <= 0 then
    return null;
  end if;
  update public.products
     set stock = stock - p_qty
   where id = p_product_id and stock >= p_qty
  returning stock into new_stock;
  return new_stock;
end;
$$;

create or replace function public.increment_stock(p_product_id int, p_qty int)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  new_stock int;
begin
  if p_qty is null or p_qty <= 0 then
    return null;
  end if;
  update public.products
     set stock = stock + p_qty
   where id = p_product_id
  returning stock into new_stock;
  return new_stock;
end;
$$;

revoke all on function public.decrement_stock(int, int) from public, anon, authenticated;
revoke all on function public.increment_stock(int, int) from public, anon, authenticated;
grant execute on function public.decrement_stock(int, int) to service_role;
grant execute on function public.increment_stock(int, int) to service_role;
