-- Eskimi Electronics — demo catalogue data (products 11-20)
-- Run after supabase/seed-catalogue.sql.

insert into public.products (id,name,slug,description,category_id,brand_id,price,old_price,wholesale_price,sku,stock,images,specs,warranty,featured,is_hot,is_new,rating,review_count) values
(11,'100W Solar Floodlight with Remote','solar-floodlight-100w','All-in-one 100W solar floodlight with 6-hour charge, dusk-to-dawn sensor and remote control. No wiring needed.',2,3,28500,38000,24000,'SOL-FL100W',64,'["https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&w=900&q=80"]','{"Power":"100W LED","Panel":"Solar built-in","Runtime":"10-12 hrs"}','12 months warranty',false,true,false,4.5,68),
(12,'550W Mono Solar Panel','550w-mono-solar-panel','550W monocrystalline solar panel, high efficiency for home solar systems. 25-year performance warranty from manufacturer.',2,3,145000,165000,126000,'SOL-PNL550',22,'["https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=900&q=80"]','{"Power":"550W","Type":"Monocrystalline","Efficiency":"21%+"}','25 yrs panel performance',false,false,false,4.7,15),
(13,'APC Back-UPS 1200VA / 650W','apc-backups-1200va','APC uninterruptible power supply for desktop, router and TV protection during outages. 4 outlets, LED indicators.
'