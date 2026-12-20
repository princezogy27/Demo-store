-- Eskimi Electronics — database schema + demo seed
-- Run this in Supabase → SQL Editor (or via psql) on a FRESH project.
-- Create your own auth users in Supabase → Authentication → Users, or sign up in the app.
-- The owner account (admin@eskimi.ng) gets an OWNER profile on first sign-in.

create table if not exists public.categories (
  id serial primary key, name text not null, slug text, image text, description text,
  created_at timestamptz default now());
create table if not exists public.brands (
  id serial primary key, name text not null, slug text,
  created_at timestamptz default now());
create table if not exists public.profiles (
  id uuid primary key, email text, name text, phone text,
  role text default 'customer', reseller_approved boolean default false,
  reseller_requested boolean default false, created_at timestamptz default now());
create table if not exists public.products (
  id serial primary key, name text not null, slug text unique, description text,
  category_id int references public.categories(id), brand_id int references public.brands(id),
  price numeric not null default 0, old_price numeric, wholesale_price numeric,
  sku text, stock int default 0, images jsonb default '[]'::jsonb, specs jsonb default '{}'::jsonb,
  warranty text default '12 months warranty', featured boolean default false,
  is_hot boolean default false, is_new boolean default false,
  rating numeric default 0, review_count int default 0, created_at timestamptz default now());
create table if not exists public.hero_slides (
  id serial primary key, headline text, subtext text, image text,
  button_text text, button_link text, sort_order int default 0, active boolean default true);
create table if not exists public.coupons (
  id serial primary key, code text unique, discount_type text default 'fixed',
  discount_value numeric default 0, min_order numeric default 0,
  expires_at timestamptz, active boolean default true);
create table if not exists public.delivery_zones (
  id serial primary key, state text, fee numeric default 0);
create table if not exists public.settings (
  id serial primary key, key text, value text);
create table if not exists public.orders (
  id serial primary key, order_number text unique, user_id uuid,
  customer_name text, phone text, email text, items jsonb,
  subtotal numeric default 0, delivery_fee numeric default 0, discount numeric default 0,
  total numeric default 0, payment_method text, payment_status text default 'unpaid',
  status text default 'Pending', address text, state text, lga text,
  delivery_method text default 'home', coupon_code text, notes text,
  created_at timestamptz default now());
create table if not exists public.reviews (
  id serial primary key, product_id int references public.products(id),
  user_name text, email text, rating int, comment text,
  verified boolean default false, approved boolean default false,
  created_at timestamptz default now());
create table if not exists public.wishlist_items (
  id serial primary key, owner_key text, product_id int references public.products(id),
  created_at timestamptz default now());
create table if not exists public.quote_requests (
  id serial primary key, type text, name text, business text, phone text, email text,
  items_needed text, quantity text, message text, status text default 'New',
  created_at timestamptz default now());
create table if not exists public.stock_logs (
  id serial primary key, product_id int, change int, reason text,
  created_at timestamptz default now());

-- Public storage bucket for product images uploaded from Admin
insert into storage.buckets (id, name, public) values ('eskimi-images','eskimi-images', true)
on conflict (id) do nothing;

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

truncate public.reviews, public.wishlist_items, public.stock_logs, public.orders,
  public.quote_requests, public.coupons, public.hero_slides, public.delivery_zones,
  public.settings, public.products, public.brands, public.categories restart identity cascade;

insert into public.categories (id, name, slug, image, description) values
(1,'CCTV & Security','cctv-security','/images/hero-cctv.jpg','Cameras, DVR/NVR kits and installation'),
(2,'Power Solutions','power-solutions','/images/hero-solar.jpg','Inverters, solar, batteries, UPS and stabilizers'),
(3,'Cables & Networking','cables-networking','/images/hero-cables.jpg','Cat6, HDMI, routers and switches'),
(4,'TVs & Audio','tvs-audio','/images/hero-tv.jpg','Smart TVs, soundbars and speakers'),
(5,'Phone Accessories','phone-accessories','https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80','Power banks, earbuds and chargers'),
(6,'Home Appliances & Computing','home-appliances','https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80','Fans, kitchen appliances, laptops and tablets');

insert into public.brands (id, name, slug) values
(1,'Hikvision','hikvision'),(2,'Dahua','dahua'),(3,'Luminous','luminous'),(4,'APC','apc'),
(5,'Samsung','samsung'),(6,'Oraimo','oraimo'),(7,'Anker','anker'),(8,'TP-Link','tp-link');

insert into public.products (id,name,slug,description,category_id,brand_id,price,old_price,wholesale_price,sku,stock,images,specs,warranty,featured,is_hot,is_new,rating,review_count) values
(1,'Hikvision 4-Channel 2MP CCTV Kit with 1TB Hard Drive','hikvision-4-channel-2mp-cctv-kit','Complete 4-camera kit: 4x 2MP dome cameras, 4ch DVR, 1TB HDD, power supply, cables and connectors. Remote viewing via Hik-Connect app. Installation available in Lagos.',1,1,185000,230000,158000,'HIK-KIT4-2MP',24,'["https://images.unsplash.com/photo-1557862921-37829c790f19?auto=format&fit=crop&w=900&q=80"]','{"Channels":"4","Camera":"2MP Dome","DVR":"4ch XVR","Storage":"1TB HDD","Viewing":"Hik-Connect App"}','12 months warranty',true,true,false,4.8,34),
(2,'Dahua 8-Channel DVR with 2MP Cameras (Kit)','dahua-8-channel-dvr-kit','8-channel XVR with 4x 2MP bullet cameras included (expandable to 8), 2TB HDD option, HDMI/VGA output and mobile app viewing.',1,2,265000,310000,228000,'DAH-KIT8-2MP',11,'["https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=900&q=80"]','{"Channels":"8","Camera":"2MP Bullet","Storage":"1TB HDD included","App":"DMSS"}','12 months warranty',true,false,false,4.7,19),
(3,'Hikvision 4MP Turret Network Camera','hikvision-4mp-turret-camera','4MP IP turret camera with colour night vision, built-in mic and H.265+ compression. PoE powered.',1,1,38500,46000,33000,'HIK-IPC-T240',58,'["https://images.unsplash.com/photo-1557862921-37829c790f19?auto=format&fit=crop&w=900&q=80"]','{"Resolution":"4MP","Lens":"2.8mm","Night Vision":"30m Colour","Power":"PoE"}','12 months warranty',false,false,true,4.6,12),
(4,'Dahua 2MP Bullet Camera','dahua-2mp-bullet-camera','2MP HDCVI bullet camera for outdoor use, IP67 weatherproof, infrared night vision to 20m.',1,2,24000,29000,20500,'DAH-HAC-B1A',73,'["https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=900&q=80"]','{"Resolution":"2MP","Weather":"IP67","IR Range":"20m"}','12 months warranty',false,false,false,4.5,27),
(5,'8-Channel PoE NVR CCTV Kit – 4 Cameras','poe-nvr-cctv-kit-8ch','8ch PoE NVR with 4x 3MP IP cameras, 1TB HDD and plug-and-play installation. Crisp digital recording with app viewing.',1,1,420000,495000,365000,'HIK-NVRKIT8',6,'["https://images.unsplash.com/photo-1555864403-583ac70d77d0?auto=format&fit=crop&w=900&q=80"]','{"Channels":"8 PoE","Camera":"3MP IP","Storage":"1TB HDD","App":"Hik-Connect"}','12 months warranty',true,false,false,4.9,9),
(6,'1080p CCTV Dome Cameras – Pack of 4','cctv-dome-1080p-pack4','Value pack of 4x 1080p dome cameras for expanding an existing DVR system. BNC connection.',1,2,96000,118000,82000,'DAH-DOME4PK',19,'["https://images.unsplash.com/photo-1580983218765-f663bec07b37?auto=format&fit=crop&w=900&q=80"]','{"Resolution":"1080p","Type":"Dome","Connection":"BNC/CVI"}','12 months warranty',false,true,false,4.4,41),
(7,'Luminous 1kVA Pure Sine Wave Inverter','luminous-1kva-inverter','1kVA / 12V pure sine wave inverter for lights, TV, fan and laptop. Fast charging, overload protection.',2,3,165000,195000,142000,'LUM-INV1K',17,'["https://images.unsplash.com/photo-1619489646924-b4fce76b1db5?auto=format&fit=crop&w=900&q=80"]','{"Capacity":"1kVA","Battery":"12V single","Waveform":"Pure Sine"}','12 months warranty',true,true,false,4.7,52),
(8,'Luminous 3.5kVA Inverter with 24V Setup','luminous-3-5kva-inverter','3.5kVA pure sine inverter for homes: fridge, TVs, lights, fans and pump. Pair with 2x 200Ah batteries. Installation available.',2,3,385000,440000,332000,'LUM-INV35K',9,'["https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=900&q=80"]','{"Capacity":"3.5kVA","Battery":"24V (2 batt)","Waveform":"Pure Sine"}','12 months warranty',true,false,false,4.8,23),
(9,'200Ah Tubular Battery (Tall Tubular)','200ah-tubular-battery','200Ah tall tubular battery for inverter systems. Long backup, low maintenance, suitable for solar charging.',2,3,210000,245000,182000,'LUM-BATT200',14,'["https://images.unsplash.com/photo-1619489646924-b4fce76b1db5?auto=format&fit=crop&w=900&q=80"]','{"Capacity":"200Ah","Type":"Tall Tubular","Voltage":"12V"}','18 months warranty',true,false,false,4.6,31),
(10,'5kWh Lithium Battery Pack 51.2V','5kwh-lithium-battery','51.2V 100Ah wall-mounted LiFePO4 lithium battery (5.12kWh). 4000+ cycles, BMS included, works with most inverters.',2,3,340000,395000,298000,'LUM-LI5K',7,'["https://images.unsplash.com/photo-1619489646924-b4fce76b1db5?auto=format&fit=crop&w=900&q=80"]','{"Capacity":"5.12kWh","Chemistry":"LiFePO4","Cycles":"4000+"}','24 months warranty',false,false,true,4.9,8),
(11,'100W Solar Floodlight with Remote','solar-floodlight-100w','All-in-one 100W solar floodlight with 6-hour charge, dusk-to-dawn sensor and remote control. No wiring needed.',2,3,28500,38000,24000,'SOL-FL100W',64,'["https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&w=900&q=80"]','{"Power":"100W LED","Panel":"Solar built-in","Runtime":"10-12 hrs"}','12 months warranty',false,true,false,4.5,68),
(12,'550W Mono Solar Panel','550w-mono-solar-panel','550W monocrystalline solar panel, high efficiency for home solar systems. 25-year performance warranty from manufacturer.',2,3,145000,165000,126000,'SOL-PNL550',22,'["https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=900&q=80"]','{"Power":"550W","Type":"Monocrystalline","Efficiency":"21%+"}','25 yrs panel performance',false,false,false,4.7,15),
(13,'APC Back-UPS 1200VA / 650W','apc-backups-1200va','APC uninterruptible power supply for desktop, router and TV protection during outages. 4 outlets, LED indicators.
'