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
(13,'APC Back-UPS 1200VA / 650W','apc-backups-1200va','APC uninterruptible power supply for desktop, router and TV protection during outages. 4 outlets, LED indicators, 3-year warranty.
',2,4,118000,135000,102000,'APC-BX1200',16,'["https://images.unsplash.com/photo-1619489646924-b4fce76b1db5?auto=format&fit=crop&w=900&q=80"]','{"Capacity":"1200VA","Outlets":"4","Runtime":"~15-30 min load dependent"}','12 months warranty',false,false,false,4.6,29),
(14,'5,000VA Servo Stabilizer','5000va-stabilizer','5kVA automatic voltage stabilizer for fridges, TVs and whole-home protection against voltage fluctuations.',2,3,72000,88000,62000,'STB-5KVA',13,'["https://images.unsplash.com/photo-1619489646924-b4fce76b1db5?auto=format&fit=crop&w=900&q=80"]','{"Capacity":"5000VA","Input":"140-260V","Output":"220V"}','12 months warranty',false,false,false,4.4,17),
(15,'Cat6 UTP Cable – 305m Box (Genuine Copper)','cat6-cable-box-305m','305m genuine copper Cat6 UTP cable for structured networking and CCTV PoE runs. Box packaging, metre markings.',3,8,68000,82000,59000,'CAB-CAT6-305',31,'["/images/hero-cables.jpg"]','{"Length":"305m","Core":"Genuine Copper","Type":"UTP Cat6"}','12 months warranty',true,true,false,4.8,44),
(16,'HDMI Cable 15m – High Speed','hdmi-cable-15m','15-metre high-speed HDMI cable for TVs, projectors and decoders. Gold-plated connectors.',3,8,12500,17000,10500,'CAB-HDMI15',88,'["https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=900&q=80"]','{"Length":"15m","Version":"HDMI 1.4 High Speed"}','6 months warranty',false,false,false,4.3,57),
(17,'HDMI Cable 3m – 4K Ultra HD','hdmi-cable-3m-4k','3m HDMI 2.0 cable supporting 4K@60Hz, HDR and ARC. Braided jacket.',3,8,8500,12000,7000,'CAB-HDMI3',120,'["https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=900&q=80"]','{"Length":"3m","Resolution":"4K@60Hz"}','6 months warranty',false,false,false,4.5,73),
(18,'RG59 Coax Cable for CCTV – 100m','rg59-coax-100m','100m RG59 coaxial cable with power pair for analogue CCTV installations.',3,2,22000,27000,19000,'CAB-RG59-100',42,'["/images/hero-cables.jpg"]','{"Length":"100m","Type":"RG59 + Power"}','6 months warranty',false,false,false,4.4,21),
(19,'TP-Link AC1200 Dual-Band Wi-Fi Router','tp-link-ac1200-router','Dual-band AC1200 router with 4 antennas, MU-MIMO and parental controls. Ideal for homes and small offices.',3,8,32000,39000,27500,'TPL-AC1200',36,'["https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=900&q=80"]','{"Wi-Fi":"AC1200 Dual Band","Ports":"4 LAN"}','12 months warranty',false,false,true,4.6,38),
(20,'8-Port Gigabit Network Switch','8-port-gigabit-switch','8-port 10/100/1000Mbps switch in metal housing for reliable wired networking and PoE camera networks (via injector).',3,8,18500,24000,15500,'TPL-SG108',54,'["https://images.unsplash.com/photo-1558494949-88563ed5f057?auto=format&fit=crop&w=900&q=80"]','{"Ports":"8 Gigabit","Housing":"Metal"}','12 months warranty',false,false,false,4.7,26),
(21,'Samsung 43" Crystal UHD 4K Smart TV','samsung-43-crystal-uhd-tv','43-inch Crystal UHD 4K Smart TV with HDR, voice remote and built-in apps (Netflix, YouTube). Two-year Samsung warranty.',4,5,385000,460000,335000,'SAM-TV43CU7002',8,'["/images/hero-tv.jpg"]','{"Size":"43 inch","Resolution":"4K UHD","OS":"Tizen Smart"}','24 months warranty',true,true,false,4.8,47),
(22,'LG 55" UHD 4K Smart TV','lg-55-uhd-4k-tv','55-inch LG UHD TV with active HDR, FilmMaker Mode and webOS smart platform.',4,5,620000,720000,545000,'LG-TV55UQ',5,'["/images/hero-tv.jpg"]','{"Size":"55 inch","Resolution":"4K UHD","OS":"webOS"}','24 months warranty',false,false,false,4.7,21),
(23,'140W Bluetooth Soundbar with Wireless Subwoofer','bluetooth-soundbar-140w','2.1ch soundbar with wireless subwoofer, HDMI ARC and Bluetooth. Big cinema sound for your TV room.',4,5,95000,125000,82000,'SB-140W',12,'["https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=900&q=80"]','{"Power":"140W","Subwoofer":"Wireless","Inputs":"HDMI ARC, Bluetooth"}','12 months warranty',false,false,false,4.5,18),
(24,'Oraimo Boom Bluetooth Speaker','oraimo-boom-speaker','Portable loud Bluetooth speaker with deep bass, 12-hour playtime and IPX5 splash resistance.',4,6,34000,45000,29000,'ORA-BOOM',27,'["https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=80"]','{"Battery":"12 hrs","Water":"IPX5"}','12 months warranty',false,false,false,4.4,33),
(25,'Oraimo 20,000mAh Fast-Charge Power Bank','oraimo-20000mah-powerbank','20,000mAh power bank with 22.5W fast charging, Type-C + USB outputs and digital display. Charges phones 3-4 times.',5,6,18500,25000,15500,'ORA-PB20000',95,'["https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=900&q=80"]','{"Capacity":"20000mAh","Output":"22.5W Fast Charge"}','12 months warranty',true,true,false,4.7,112),
(26,'Oraimo True Wireless Earbuds with ENC','oraimo-wireless-earbuds','True wireless earbuds with hybrid ENC calls, 36-hour total playtime and low-latency gaming mode.',5,6,16500,23000,13800,'ORA-EARBUDS',140,'["https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=900&q=80"]','{"Battery":"36 hrs total","Calls":"ENC","BT":"5.3"}','12 months warranty',true,true,false,4.6,98),
(27,'Anker PowerCore 26800mAh Power Bank','anker-powercore-26800','Premium 26,800mAh Anker power bank with dual USB fast charging and PowerIQ technology.',5,7,42000,52000,36500,'ANK-PB26800',33,'["https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=900&q=80"]','{"Capacity":"26800mAh","Tech":"PowerIQ"}','18 months warranty',false,false,false,4.8,61),
(28,'25W Fast Charger + Type-C Cable','25w-fast-charger-typec','25W PD fast wall charger with braided Type-C to Type-C cable. Charges Samsung/iPhone rapidly and safely.',5,6,9500,14000,7800,'ORA-CH25W',180,'["https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=900&q=80"]','{"Power":"25W PD","Cable":"60W Type-C"}','6 months warranty',false,false,false,4.5,84),
(29,'Smart Watch with Bluetooth Calling','smart-watch-bt-call','1.85-inch smart watch with Bluetooth calling, heart-rate/spo2 tracking, 120+ sport modes and 7-day battery.',5,6,28000,40000,23500,'SW-BTCALL',46,'["https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=900&q=80"]','{"Display":"1.85in","Calls":"Bluetooth","Battery":"7 days"}','12 months warranty',false,false,true,4.3,39),
(30,'18" Standing Fan with Remote (Rechargeable Option)','standing-fan-18-remote','18-inch standing fan with remote, 3 speeds, oscillation and LED display. Quiet copper motor.',6,5,45000,58000,38500,'FAN-ST18',38,'["https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=900&q=80"]','{"Size":"18 inch","Control":"Remote","Speeds":"3"}','12 months warranty',false,false,false,4.5,44),
(31,'2-in-1 Blender with Grinder 1.5L','blender-2in1-15l','2-in-1 blender and grinder, 1.5L unbreakable jar, stainless blades and 2-speed pulse control.',6,5,32500,45000,27500,'BLD-2IN1',29,'["https://images.unsplash.com/photo-1570222094114-d054a817e56b?auto=format&fit=crop&w=900&q=80"]','{"Jar":"1.5L","Functions":"Blend + Grind"}','12 months warranty',false,false,false,4.4,36),
(32,'Electric Kettle 1.8L Stainless','electric-kettle-18l','1.8L stainless steel electric kettle with auto shut-off and cordless base. Boils in minutes.',6,5,11000,16000,9200,'KT-E18L',77,'["https://images.unsplash.com/photo-1594213114663-d94db9b17125?auto=format&fit=crop&w=900&q=80"]','{"Capacity":"1.8L","Material":"Stainless"}','12 months warranty',false,true,false,4.6,59),
(33,'HP Laptop 15 – Intel Core i5, 16GB RAM, 512GB SSD','hp-laptop-15-i5-16gb','15.6-inch HP laptop, Intel Core i5 12th gen, 16GB RAM, 512GB SSD, FHD display, Windows 11. Ideal for office and school.',6,5,450000,520000,395000,'HP-15-I5-16',7,'["https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80"]','{"CPU":"Intel Core i5","RAM":"16GB","Storage":"512GB SSD","Display":"15.6in FHD"}','12 months warranty',true,false,false,4.7,14),
(34,'10.1" Android Tablet – 128GB, Wi-Fi + SIM','android-tablet-10inch-128gb','10.1-inch Android tablet with 128GB storage, 4GB RAM, dual SIM and quad-core processor. Great for kids learning and media.',6,6,120000,148000,102000,'TAB-10-128',15,'["https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=900&q=80"]','{"Display":"10.1in","Storage":"128GB","SIM":"Dual"}','12 months warranty',false,false,true,4.3,11);

insert into public.hero_slides (headline, subtext, image, button_text, button_link, sort_order, active) values
('Complete CCTV Kits — Installed & Warrantied','4 & 8-channel Hikvision and Dahua kits with DVR, cameras, cables and setup guide. From ₦96,000.','/images/hero-cctv.jpg','Shop CCTV Kits','/shop?category=1',1,true),
('Power Solutions That Beat Interruptions','Inverters, lithium & tubular batteries, solar panels and UPS — correctly sized for your home or office.','/images/hero-solar.jpg','Power Solutions','/shop?category=2',2,true),
('Cables, Networking & Accessories','Cat6 boxes, HDMI, routers and genuine phone accessories at Alaba wholesale prices — delivered nationwide.','/images/hero-cables.jpg','Cables & Accessories','/shop?category=3',3,true),
('Big-Screen TVs & Sound — Deals This Week','43"–55" 4K Smart TVs and soundbars from authorised stock with warranty. Pay on delivery in Lagos.','/images/hero-tv.jpg','Shop TVs & Audio','/shop?category=4',4,true);

insert into public.coupons (code, discount_type, discount_value, min_order, active) values
('WELCOME10','percent',10,50000,true),
('ESKIMI5K','fixed',5000,100000,true),
('POWER15','percent',15,300000,true);

insert into public.delivery_zones (state, fee) values
('Lagos',2000),('Ogun',3500),('Oyo',5000),('FCT - Abuja',6000),('Abuja',6000),
('Rivers',7500),('Delta',6500),('Enugu',7000),('Kano',8000),('Anambra',7000);

insert into public.settings (key, value) values
('store_name','Eskimi Electronics'),('phone','0801 234 5678'),('whatsapp','2348012345678'),
('email','sales@eskimielectronics.ng'),('address','Shop 12, Alaba International Market, Ojo, Lagos'),
('hours','Mon–Sat 8:00am–7:00pm · Sun 12:00–6:00pm'),('free_delivery_threshold','500000'),
('instagram',''),('facebook',''),('tiktok','');

insert into public.reviews (product_id, user_name, email, rating, comment, verified, approved) values
(1,'Chinedu O.','demo@eskimi.ng',5,'Installed 3 kits from Eskimi this month. DVR setup took 10 minutes and remote viewing works perfectly for my clients.',true,true),
(7,'Mrs. Adeyemi','demo@eskimi.ng',5,'Runs my TV, fan and lights all night. Genuine Luminous with warranty card. Highly recommended.',true,true),
(15,'Bello S.','demo@eskimi.ng',5,'Genuine copper Cat6 as promised — tested every metre. Best price I found in Alaba.',true,true),
(21,'Fatima B.','demo@eskimi.ng',4,'Picture is sharp and delivery to Abuja took 2 days. Sound could be better, so consider a soundbar.',true,true),
(25,'Emeka N.','demo@eskimi.ng',5,'Charges my phone 3 times over. Fast charging actually works. Bought a second one for my wife.',true,true),
(11,'Tunde A.','demo@eskimi.ng',4,'Very bright floodlight for my gate. Remote works well. Solar charges even on cloudy days.',false,true);

insert into public.orders (order_number, customer_name, phone, email, items, subtotal, delivery_fee, discount, total, payment_method, payment_status, status, address, state, lga, delivery_method, coupon_code) values
('ESK-2026-1001','Demo Customer','08012345678','demo@eskimi.ng','[{"productId":25,"name":"Oraimo 20,000mAh Fast-Charge Power Bank","price":18500,"qty":2}]'::jsonb,37000,2000,0,39000,'pod','unpaid','Delivered','12 Allen Avenue, Ikeja','Lagos','Ikeja','home',null),
('ESK-2026-1002','Demo Customer','08012345678','demo@eskimi.ng','[{"productId":15,"name":"Cat6 UTP Cable – 305m Box (Genuine Copper)","price":68000,"qty":1},{"productId":17,"name":"HDMI Cable 3m – 4K Ultra HD","price":8500,"qty":2}]'::jsonb,85000,2000,5000,82000,'paystack','paid','Out for Delivery','12 Allen Avenue, Ikeja','Lagos','Ikeja','home','ESKIMI5K'),
('ESK-2026-1003','Chinedu Okafor','08034567890','chinedu@example.com','[{"productId":2,"name":"Dahua 8-Channel DVR with 2MP Cameras (Kit)","price":265000,"qty":1}]'::jsonb,265000,0,0,265000,'paystack','paid','Packed','5 Adeola Odeku St, Victoria Island','Lagos','Eti-Osa','home',null),
('ESK-2026-1004','Fatima Bello','07098765432','fatima@example.com','[{"productId":21,"name":"Samsung 43\" Crystal UHD 4K Smart TV","price":385000,"qty":1}]'::jsonb,385000,6000,0,391000,'pod','unpaid','Confirmed','Plot 8 Aminu Kano Crescent, Wuse 2','FCT - Abuja','Abuja Municipal','home',null),
('ESK-2026-1005','Demo Customer','08012345678','demo@eskimi.ng','[{"productId":11,"name":"100W Solar Floodlight with Remote","price":28500,"qty":1}]'::jsonb,28500,0,0,28500,'whatsapp','unpaid','Pending','Pickup','Lagos','Ojo','pickup',null);

insert into public.stock_logs (product_id, change, reason)
select id, stock, 'Initial seeded stock' from public.products;

select setval('public.categories_id_seq', (select max(id) from public.categories));
select setval('public.brands_id_seq', (select max(id) from public.brands));
select setval('public.products_id_seq', (select max(id) from public.products));
select setval('public.orders_id_seq', (select max(id) from public.orders));
select setval('public.reviews_id_seq', (select max(id) from public.reviews));
