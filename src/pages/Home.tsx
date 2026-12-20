import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight, Star, Quote, Send, Zap, Cctv, Cable, ShieldCheck, Truck, Wrench, ShoppingCart } from 'lucide-react';
import { apiGet, apiPost } from '../lib/api';
import ProductCard, { TrustStrip, SkeletonCard } from '../components/ProductCard';
import { waLink, formatNaira } from '../lib/format';
import { errorMessage, type Category, type HeroSlide, type Product, type ProductListResponse } from '../lib/types';

const FALLBACK_SLIDES: HeroSlide[] = [
  { id: 1, headline: 'Complete CCTV Kits — Installed & Warrantied', subtext: '4 & 8-channel Hikvision and Dahua kits with DVR, cameras, cables and free setup guide. From ₦96,000.', button_text: 'Shop CCTV Kits', button_link: '/shop?category=1', image: '/images/hero-cctv.jpg' },
  { id: 2, headline: 'Power Solutions That Beat NEPA Interruptions', subtext: 'Inverters, lithium & tubular batteries, solar panels and UPS — sized correctly for your home or office.', button_text: 'Power Solutions', button_link: '/shop?category=2', image: '/images/hero-solar.jpg' },
  { id: 3, headline: 'Cables, Networking & Accessories', subtext: 'Cat6 boxes, HDMI, routers and genuine phone accessories at Alaba wholesale prices — delivered nationwide.', button_text: 'Cables & Accessories', button_link: '/shop?category=3', image: '/images/hero-cables.jpg' },
  { id: 4, headline: 'Big-Screen TVs & Sound, Deals This Week', subtext: '43"–55" 4K Smart TVs and soundbars from authorised stock with warranty. Pay on delivery in Lagos.', button_text: 'Shop TVs & Audio', button_link: '/shop?category=4', image: '/images/hero-tv.jpg' },
];

function Hero() {
  const [slides, setSlides] = useState<HeroSlide[]>(FALLBACK_SLIDES);
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  useEffect(() => { apiGet<HeroSlide[]>('/api/content?resource=hero').then(d => { if (Array.isArray(d) && d.length) setSlides(d); }).catch(() => { /* keep fallback slides */ }); }, []);
  useEffect(() => {
    if (paused || slides.length < 2) return;
    const t = setInterval(() => setIdx(i => (i + 1) % slides.length), 5000);
    return () => clearInterval(t);
  }, [paused, slides.length]);
  const prev = () => setIdx(i => (i - 1 + slides.length) % slides.length);
  const next = () => setIdx(i => (i + 1) % slides.length);
  return (
    <section aria-label="Featured promotions" className="relative bg-navy overflow-hidden" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onTouchStart={e => { touchX.current = e.touches[0].clientX; }} onTouchEnd={e => { if (touchX.current === null) return; const dx = e.changedTouches[0].clientX - touchX.current; if (Math.abs(dx) > 45) { if (dx < 0) next(); else prev(); } touchX.current = null; }}>
      <div className="relative h-[340px] sm:h-[420px] lg:h-[470px]">
        {slides.map((s, i) => (
          <div key={s.id || i} className={`absolute inset-0 transition-opacity duration-[1200ms] ${i === idx ? 'opacity-100 z-10' : 'opacity-0 z-0'}`} aria-hidden={i !== idx}>
            <img src={s.image} alt={s.headline} loading={i === 0 ? 'eager' : 'lazy'} className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-navy/95 via-navy/75 to-navy/20" />
            <div className="relative max-w-7xl mx-auto px-4 h-full flex flex-col justify-center max-w-2xl ml-0 lg:ml-[max(1rem,calc((100vw-80rem)/2+1rem))]" style={{ maxWidth: '42rem' }}>
              <span className="inline-flex w-fit bg-ambercta text-navy text-[11px] font-extrabold tracking-wide px-2.5 py-1 rounded-full mb-3">ORIGINAL · GUARANTEED · DELIVERED</span>
              <h1 className="text-white font-display font-extrabold text-3xl sm:text-5xl leading-[1.08]">{s.headline}</h1>
              <p className="text-blue-100 mt-3 text-sm sm:text-lg max-w-xl">{s.subtext}</p>
              <div className="flex flex-wrap gap-3 mt-6">
                <Link to={s.button_link || '/shop'} className="bg-ambercta text-navy font-bold px-6 py-3 rounded-xl hover:bg-yellow-400 inline-flex items-center gap-2">{s.button_text || 'Shop Now'} <ArrowRight size={18} /></Link>
                <a href={waLink(`Hello Eskimi Electronics, I'm interested in: ${s.headline}`)} target="_blank" rel="noreferrer" className="bg-white/10 border border-white/40 text-white font-semibold px-6 py-3 rounded-xl hover:bg-white/20">Order on WhatsApp</a>
              </div>
            </div>
          </div>
        ))}
      </div>
      {slides.length > 1 && (<>
        <button onClick={prev} aria-label="Previous slide" className="absolute left-3 top-1/2 -translate-y-1/2 z-20 bg-white/90 hover:bg-white rounded-full p-2 shadow"><ChevronLeft /></button>
        <button onClick={next} aria-label="Next slide" className="absolute right-3 top-1/2 -translate-y-1/2 z-20 bg-white/90 hover:bg-white rounded-full p-2 shadow"><ChevronRight /></button>
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-2">
          {slides.map((_, i) => <button key={i} onClick={() => setIdx(i)} aria-label={`Go to slide ${i + 1}`} className={`h-2.5 rounded-full transition-all ${i === idx ? 'w-8 bg-ambercta' : 'w-2.5 bg-white/60 hover:bg-white'}`} />)}
        </div>
      </>)}
    </section>
  );
}

function ProductRow({ title, subtitle, items, loading, link }: { title: string; subtitle: string; items: Product[]; loading: boolean; link?: string }) {
  if (!loading && (!items || items.length === 0)) return null;
  return (
    <section className="max-w-7xl mx-auto px-4 mt-10">
      <div className="flex items-end justify-between gap-3 mb-4">
        <div><h2 className="font-display text-xl sm:text-2xl font-extrabold text-navy">{title}</h2><p className="text-sm text-slate-500">{subtitle}</p></div>
        {link && <Link to={link} className="text-brand font-bold text-sm shrink-0 inline-flex items-center gap-1">View all <ArrowRight size={15} /></Link>}
      </div>
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 snap-x">
        {loading ? Array.from({ length: 5 }).map((_, i) => <div key={i} className="min-w-[220px] max-w-[220px] w-[220px] snap-start"><SkeletonCard /></div>)
          : items.map(p => <div key={p.id} className="min-w-[220px] max-w-[220px] w-[220px] snap-start flex"><ProductCard product={p} /></div>)}
      </div>
    </section>
  );
}

const CAT_IMAGES: Record<number, string> = { 1: 'https://images.unsplash.com/photo-1557862921-37829c790f19?auto=format&fit=crop&w=600&q=80', 2: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=600&q=80', 3: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=600&q=80', 4: 'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=600&q=80', 5: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=600&q=80', 6: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=600&q=80' };

export default function Home() {
  const [cats, setCats] = useState<Category[]>([]);
  const [hot, setHot] = useState<Product[]>([]); const [newArr, setNewArr] = useState<Product[]>([]); const [best, setBest] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState(''); const [phone, setPhone] = useState(''); const [subbed, setSubbed] = useState(false); const [subErr, setSubErr] = useState('');
  useEffect(() => {
    (async () => {
      try {
        const [c, h, n, b] = await Promise.all([
          apiGet<Category[]>('/api/content?resource=categories').catch(() => [] as Category[]),
          apiGet<ProductListResponse>('/api/products?flag=hot&limit=10'),
          apiGet<ProductListResponse>('/api/products?flag=new&limit=10'),
          apiGet<ProductListResponse>('/api/products?sort=popular&limit=10'),
        ]);
        setCats(Array.isArray(c) ? c : []); setHot(h.items || []); setNewArr(n.items || []); setBest(b.items || []);
      } catch (e) { console.error(e); } finally { setLoading(false); }
    })();
  }, []);
  async function subscribe(e: FormEvent) {
    e.preventDefault(); setSubErr('');
    if (!phone && !email) { setSubErr('Enter your phone (for WhatsApp deals) or email.'); return; }
    try { await apiPost('/api/quotes', { type: 'newsletter', name: email.split('@')[0] || 'Newsletter subscriber', phone: phone || email, email, message: 'Subscribe to deals & promo updates' }); setSubbed(true); }
    catch (err) { setSubErr(errorMessage(err, 'Could not subscribe. Please try WhatsApp.')); }
  }
  return (
    <main>
      <Hero />
      <TrustStrip />
      <section className="max-w-7xl mx-auto px-4 mt-10">
        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-navy">Shop by Category</h2>
        <p className="text-sm text-slate-500 mb-4">Genuine stock, verified warranty — retail and wholesale prices.</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {loading ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-36 skeleton rounded-2xl" />) : cats.map(c => (
            <Link key={c.id} to={`/shop?category=${c.id}`} className="group relative rounded-2xl overflow-hidden h-32 sm:h-40 bg-navy">
              <img src={c.image || CAT_IMAGES[c.id]} alt={c.name} loading="lazy" className="absolute inset-0 w-full h-full object-cover opacity-90 group-hover:scale-110 transition duration-500" />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/95 via-navy/30 to-transparent" />
              <span className="absolute bottom-0 p-3 text-white font-display font-bold text-sm sm:text-base leading-tight">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>
      <ProductRow title="Hot Deals" subtitle="Discounted genuine stock — while it lasts. Use code ESKIMI5K for ₦5,000 off orders over ₦100,000." items={hot} loading={loading} link="/shop?flag=hot" />
      <ProductRow title="New Arrivals" subtitle="Latest stock just landed at Alaba." items={newArr} loading={loading} link="/shop?sort=newest" />
      <section className="max-w-7xl mx-auto px-4 mt-10 grid md:grid-cols-2 gap-4">
        <Link to="/shop?category=1" className="group relative rounded-3xl overflow-hidden bg-navy min-h-[190px] flex">
          <img src="https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=1000&q=80" alt="CCTV installation" loading="lazy" className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:scale-105 transition duration-500" />
          <div className="relative p-6 flex flex-col justify-end text-white">
            <span className="bg-ambercta text-navy text-[11px] font-extrabold px-2 py-1 rounded-full w-fit mb-2">CCTV & SECURITY</span>
            <h3 className="font-display text-2xl font-extrabold">Complete CCTV Kits + Installation</h3>
            <p className="text-blue-100 text-sm mt-1">DVR/NVR, cameras, cabling & setup. Site survey in Lagos from ₦15,000.</p>
            <span className="mt-3 inline-flex items-center gap-1 font-bold text-ambercta">Shop CCTV Kits <ArrowRight size={16} /></span>
          </div>
        </Link>
        <Link to="/shop?category=2" className="group relative rounded-3xl overflow-hidden bg-navy min-h-[190px] flex">
          <img src="https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&w=1000&q=80" alt="Solar power solutions" loading="lazy" className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:scale-105 transition duration-500" />
          <div className="relative p-6 flex flex-col justify-end text-white">
            <span className="bg-ambercta text-navy text-[11px] font-extrabold px-2 py-1 rounded-full w-fit mb-2">POWER SOLUTIONS</span>
            <h3 className="font-display text-2xl font-extrabold">Inverter, Solar & Battery Systems</h3>
            <p className="text-blue-100 text-sm mt-1">Correctly sized 1kVA–5kVA systems, installed and warrantied.</p>
            <span className="mt-3 inline-flex items-center gap-1 font-bold text-ambercta">Shop Power <ArrowRight size={16} /></span>
          </div>
        </Link>
      </section>
      <ProductRow title="Best Sellers" subtitle="What installers and homes across Nigeria buy most." items={best} loading={loading} link="/shop?sort=popular" />
      <section className="max-w-7xl mx-auto px-4 mt-10">
        <div className="bg-navy rounded-3xl overflow-hidden grid md:grid-cols-2">
          <div className="p-6 sm:p-10 text-white flex flex-col justify-center">
            <span className="flex items-center gap-2 text-ambercta font-bold text-sm"><Wrench size={18} /> INSTALLATION SERVICES</span>
            <h3 className="font-display text-2xl sm:text-3xl font-extrabold mt-2">We install what we sell — anywhere in Lagos & Ogun</h3>
            <ul className="mt-4 space-y-2 text-blue-100 text-sm">
              <li className="flex gap-2"><Cctv size={17} className="text-ambercta shrink-0" /> CCTV camera installation, DVR/NVR setup & remote viewing</li>
              <li className="flex gap-2"><Zap size={17} className="text-ambercta shrink-0" /> Solar, inverter & battery installation with load audit</li>
              <li className="flex gap-2"><Cable size={17} className="text-ambercta shrink-0" /> Structured cabling for offices, shops & estates</li>
            </ul>
            <div className="flex flex-wrap gap-3 mt-6">
              <Link to="/services" className="bg-ambercta text-navy font-bold px-5 py-3 rounded-xl">Book Installation</Link>
              <a href={waLink('Hello Eskimi, I want to book an installation.')} target="_blank" rel="noreferrer" className="border border-white/40 font-semibold px-5 py-3 rounded-xl">WhatsApp Us</a>
            </div>
          </div>
          <img src="https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1000&q=80" alt="Installation technician at work" loading="lazy" className="h-56 md:h-full w-full object-cover" />
        </div>
      </section>
      <section className="max-w-7xl mx-auto px-4 mt-12">
        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-navy text-center">Trusted by Homes, Installers & Resellers</h2>
        <p className="text-center text-sm text-slate-500 mt-1">Real reviews from verified Eskimi customers.</p>
        <div className="grid md:grid-cols-3 gap-4 mt-6">
          {[
            { name: 'Chinedu O. — Installer, Ikeja', text: 'I buy Hikvision kits and Cat6 boxes weekly for my installations. Prices are true wholesale, stock is always available, and delivery to Ikeja is same day.', stars: 5 },
            { name: 'Mrs. Adeyemi — Homeowner, Lekki', text: 'They assessed our load, sold us a 3.5kVA inverter with lithium battery and installed it the next day. No more generator noise. Genuine warranty card given.', stars: 5 },
            { name: 'Fatima B. — Reseller, Abuja', text: 'Approved reseller pricing saved my shop. Orders confirmed on WhatsApp within minutes, and goods reached Abuja in 2 days, well packed.', stars: 5 },
          ].map((t, i) => (
            <figure key={i} className="bg-white border border-slate-200 rounded-2xl p-5 fade-up">
              <Quote className="text-brand mb-2" size={22} />
              <div className="flex gap-0.5 mb-2">{Array.from({ length: t.stars }).map((_, j) => <Star key={j} size={14} className="text-ambercta fill-ambercta" />)}</div>
              <blockquote className="text-sm text-slate-700 leading-relaxed">“{t.text}”</blockquote>
              <figcaption className="mt-3 font-bold text-navy text-sm flex items-center gap-2"><span className="bg-navy text-white w-8 h-8 rounded-full flex items-center justify-center text-xs font-display">{t.name[0]}</span>{t.name}</figcaption>
            </figure>
          ))}
        </div>
        <div className="mt-8 bg-white border border-slate-200 rounded-2xl px-5 py-5">
          <p className="text-center text-[11px] tracking-[0.2em] font-bold text-slate-400 mb-3">WE STOCK GENUINE BRANDS</p>
          <div className="flex flex-wrap justify-center gap-x-8 gap-y-3 font-display font-extrabold text-slate-400 text-lg sm:text-xl">
            <span>HIKVISION</span><span>DAHUA</span><span>LUMINOUS</span><span>APC</span><span>SAMSUNG</span><span>ORAIMO</span><span>ANKER</span><span>TP-LINK</span>
          </div>
        </div>
      </section>
      <section className="max-w-7xl mx-auto px-4 mt-10">
        <div className="bg-gradient-to-r from-ambercta to-yellow-400 rounded-3xl p-6 sm:p-8 grid md:grid-cols-2 gap-5 items-center">
          <div>
            <h3 className="font-display text-2xl font-extrabold text-navy flex items-center gap-2"><ShoppingCart /> Get Deals First on WhatsApp</h3>
            <p className="text-navy/80 text-sm mt-1">Hot deals, restock alerts and reseller price updates. No spam — only offers. Or shop now: e.g. Oraimo power bank {formatNaira(18500)}.</p>
          </div>
          {subbed ? <p className="bg-navy text-white rounded-xl px-5 py-4 font-semibold flex items-center gap-2"><ShieldCheck /> You're subscribed! We'll WhatsApp/email you the latest deals. <a className="underline" href={waLink('Hi Eskimi, please add me to your deals list.')} target="_blank" rel="noreferrer">Confirm on WhatsApp</a></p> : (
            <form onSubmit={subscribe} className="space-y-2">
              <div className="flex flex-col sm:flex-row gap-2">
                <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="WhatsApp number e.g. 0801 234 5678" className="flex-1 rounded-xl px-4 py-3 text-sm border-2 border-transparent" inputMode="tel" />
                <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email (optional)" type="email" className="flex-1 rounded-xl px-4 py-3 text-sm border-2 border-transparent" />
                <button className="bg-navy text-white font-bold px-5 py-3 rounded-xl flex items-center justify-center gap-2"><Send size={16} /> Subscribe</button>
              </div>
              {subErr && <p className="text-sm font-semibold text-red-800">{subErr}</p>}
            </form>
          )}
        </div>
        <p className="flex items-center justify-center gap-2 text-xs text-slate-400 mt-4"><Truck size={14} /> Free delivery in Lagos on orders over ₦500,000 · Nationwide delivery · Pay on Delivery in selected locations</p>
      </section>
    </main>
  );
}
export { FALLBACK_SLIDES };
