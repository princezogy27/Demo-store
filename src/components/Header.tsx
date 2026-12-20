import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, User, Menu, X, Phone, MapPin, Heart, GitCompareArrows, ChevronDown, Clock } from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import { useAuth } from '../contexts/AuthContext';
import { apiGet } from '../lib/api';
import { formatNaira, WHATSAPP_NUMBER } from '../lib/format';
import type { Category, Product, ProductListResponse } from '../lib/types';

const NAV = [
  { label: 'CCTV & Security', to: '/shop?category=1' },
  { label: 'Power Solutions', to: '/shop?category=2' },
  { label: 'Cables & Networking', to: '/shop?category=3' },
  { label: 'TVs & Audio', to: '/shop?category=4' },
  { label: 'Phone Accessories', to: '/shop?category=5' },
  { label: 'Home Appliances', to: '/shop?category=6' },
  { label: 'Hot Deals', to: '/shop?flag=hot' },
  { label: 'Installation Services', to: '/services' },
  { label: 'Wholesale', to: '/wholesale' },
];

export default function Header() {
  const { cartCount, wishlist, compare } = useStore();
  const { user, isAdmin } = useAuth();
  const [q, setQ] = useState('');
  const [suggest, setSuggest] = useState<Product[]>([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cats, setCats] = useState<Category[]>([]);
  const navigate = useNavigate();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { apiGet<Category[]>('/api/content?resource=categories').then(d => Array.isArray(d) && setCats(d)).catch(() => { /* categories are optional */ }); }, []);
  useEffect(() => {
    if (q.trim().length < 2) return;
    clearTimeout(timer.current ?? undefined);
    timer.current = setTimeout(async () => {
      try {
        const d = await apiGet<ProductListResponse>(`/api/products?search=${encodeURIComponent(q)}&limit=6`);
        setSuggest(d.items || []); setShowSuggest(true);
      } catch { /* search suggestions are optional */ }
    }, 280);
  }, [q]);
  function onSearchChange(value: string) {
    setQ(value);
    if (value.trim().length < 2) { setSuggest([]); setShowSuggest(false); }
  }
  function submit(e: FormEvent) { e.preventDefault(); setShowSuggest(false); navigate(`/shop?search=${encodeURIComponent(q)}`); }
  const mobileLinks: { label: string; to: string }[] = cats.length ? cats.map(c => ({ label: c.name, to: `/shop?category=${c.id}` })) : NAV;
  return (
    <header className="sticky top-0 z-40 shadow-sm">
      <div className="bg-navy text-white text-[12px]">
        <div className="max-w-7xl mx-auto px-4 py-1.5 flex items-center gap-4 overflow-x-auto no-scrollbar whitespace-nowrap">
          <span className="flex items-center gap-1"><MapPin size={12} className="text-ambercta" /> Alaba International Market, Lagos</span>
          <a href={`tel:+${WHATSAPP_NUMBER}`} className="flex items-center gap-1 hover:text-ambercta"><Phone size={12} className="text-ambercta" /> 0801 234 5678</a>
          <span className="hidden md:flex items-center gap-1"><Clock size={12} className="text-ambercta" /> Mon–Sat 8am–7pm · Sun 12–6pm</span>
          <span className="ml-auto hidden sm:block text-blue-200">Original. Guaranteed. Delivered.</span>
          <Link to="/track" className="hover:text-ambercta font-semibold">Track Order</Link>
        </div>
      </div>
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
          <button className="lg:hidden p-2 -ml-2" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Menu">{mobileOpen ? <X /> : <Menu />}</button>
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <span className="bg-navy text-white font-display font-extrabold rounded-xl px-2.5 py-1.5 text-lg leading-none">E<span className="text-ambercta">.</span></span>
            <span className="leading-tight">
              <span className="block font-display font-extrabold text-navy text-[17px] sm:text-xl">ESKIMI <span className="text-brand">ELECTRONICS</span></span>
              <span className="hidden sm:block text-[10px] tracking-[0.18em] text-slate-400 font-semibold">ORIGINAL · GUARANTEED · DELIVERED</span>
            </span>
          </Link>
          <form onSubmit={submit} className="flex-1 max-w-2xl mx-auto relative hidden md:block">
            <div className="flex border-2 border-navy rounded-xl overflow-hidden focus-within:border-brand">
              <input value={q} onChange={e => onSearchChange(e.target.value)} onFocus={() => suggest.length > 0 && setShowSuggest(true)} placeholder="Search CCTV kits, inverters, HDMI cables, TVs…" className="flex-1 px-4 py-2.5 text-sm border-0" aria-label="Search products" />
              <button className="bg-ambercta text-navy px-4 font-bold flex items-center gap-1 text-sm" aria-label="Search"><Search size={18} /> Search</button>
            </div>
            {showSuggest && suggest.length > 0 && (
              <div className="absolute top-full left-0 right-0 bg-white border border-slate-200 rounded-xl shadow-xl mt-1 overflow-hidden z-50" onMouseLeave={() => setShowSuggest(false)}>
                {suggest.map(p => (
                  <Link key={p.id} to={`/product/${p.slug}`} onClick={() => setShowSuggest(false)} className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-0">
                    <img src={Array.isArray(p.images) ? (p.images[0] || '') : ''} alt="" className="w-10 h-10 rounded-lg object-cover bg-slate-100" />
                    <span className="flex-1 min-w-0"><span className="block text-sm font-semibold text-navy truncate">{p.name}</span><span className="block text-xs text-slate-400">{p.brands?.name || ''}</span></span>
                    <span className="text-sm font-bold text-brand">{formatNaira(p.price)}</span>
                  </Link>
                ))}
              </div>
            )}
          </form>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <Link to="/compare" className="relative p-2 text-slate-600 hover:text-brand" aria-label="Compare"><GitCompareArrows size={21} />{compare.length > 0 && <span className="absolute -top-0.5 -right-0.5 bg-navy text-white text-[10px] font-bold rounded-full w-4.5 h-4.5 min-w-[18px] min-h-[18px] flex items-center justify-center">{compare.length}</span>}</Link>
            <Link to="/wishlist" className="relative p-2 text-slate-600 hover:text-red-500" aria-label="Wishlist"><Heart size={21} />{wishlist.length > 0 && <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-[18px] min-h-[18px] flex items-center justify-center">{wishlist.length}</span>}</Link>
            <Link to={user ? '/account' : '/login'} className="hidden sm:flex items-center gap-1.5 p-2 text-slate-700 hover:text-brand" aria-label="Account"><User size={21} /><span className="text-xs font-semibold leading-tight hidden xl:block">{user ? 'Account' : 'Sign In'}<span className="block text-[10px] text-slate-400 font-normal">Hello, {user ? (user.email || '').split('@')[0] : 'Guest'}</span></span></Link>
            <Link to="/cart" className="relative bg-navy text-white rounded-xl px-3 py-2 flex items-center gap-1.5 hover:bg-navy2" aria-label="Cart"><ShoppingCart size={19} /><span className="text-sm font-bold hidden sm:inline">Cart</span>{cartCount > 0 && <span className="absolute -top-1.5 -right-1.5 bg-ambercta text-navy text-[11px] font-extrabold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1">{cartCount}</span>}</Link>
          </div>
        </div>
        <form onSubmit={submit} className="px-4 pb-3 md:hidden relative">
          <div className="flex border-2 border-navy rounded-xl overflow-hidden">
            <input value={q} onChange={e => onSearchChange(e.target.value)} placeholder="Search products…" className="flex-1 px-3 py-2.5 text-sm border-0" aria-label="Search products" />
            <button className="bg-ambercta text-navy px-3" aria-label="Search"><Search size={18} /></button>
          </div>
          {showSuggest && suggest.length > 0 && (
            <div className="absolute left-4 right-4 top-full bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden z-50">
              {suggest.map(p => <Link key={p.id} to={`/product/${p.slug}`} onClick={() => setShowSuggest(false)} className="flex justify-between px-3 py-2.5 border-b border-slate-100 text-sm"><span className="truncate pr-2 font-medium text-navy">{p.name}</span><span className="font-bold text-brand shrink-0">{formatNaira(p.price)}</span></Link>)}
            </div>
          )}
        </form>
        <nav className="hidden lg:block border-t border-slate-100">
          <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 overflow-x-auto no-scrollbar">
            <span className="flex items-center gap-1 text-brand font-bold text-sm pr-2 py-2.5 shrink-0">Shop by Category <ChevronDown size={14} /></span>
            {cats.length ? cats.map(c => <Link key={c.id} to={`/shop?category=${c.id}`} className="px-3 py-2.5 text-sm font-medium text-slate-700 hover:text-brand whitespace-nowrap">{c.name}</Link>) : NAV.map((n, i) => <Link key={i} to={n.to} className="px-3 py-2.5 text-sm font-medium text-slate-700 hover:text-brand whitespace-nowrap">{n.label}</Link>)}
            {isAdmin && <Link to="/admin" className="px-3 py-2.5 text-sm font-bold text-white bg-red-600 rounded-lg my-1 ml-2 whitespace-nowrap">Admin Dashboard</Link>}
          </div>
        </nav>
      </div>
      {mobileOpen && (
        <div className="lg:hidden bg-navy text-white px-4 py-3 space-y-1 fade-up">
          {mobileLinks.map((n, i) => (
            <Link key={i} to={n.to} onClick={() => setMobileOpen(false)} className="block py-2.5 px-2 rounded-lg hover:bg-white/10 font-medium">{n.label}</Link>
          ))}
          <Link to="/services" onClick={() => setMobileOpen(false)} className="block py-2.5 px-2 rounded-lg hover:bg-white/10 font-medium">Installation Services</Link>
          <Link to="/wholesale" onClick={() => setMobileOpen(false)} className="block py-2.5 px-2 rounded-lg hover:bg-white/10 font-medium">Wholesale / Reseller</Link>
          <Link to="/track" onClick={() => setMobileOpen(false)} className="block py-2.5 px-2 rounded-lg hover:bg-white/10 font-medium">Track Your Order</Link>
          <Link to={user ? '/account' : '/login'} onClick={() => setMobileOpen(false)} className="block py-2.5 px-2 rounded-lg hover:bg-white/10 font-medium">{user ? 'My Account' : 'Sign In / Register'}</Link>
          {isAdmin && <Link to="/admin" onClick={() => setMobileOpen(false)} className="block py-2.5 px-2 rounded-lg bg-red-600 font-bold">Admin Dashboard</Link>}
        </div>
      )}
    </header>
  );
}
