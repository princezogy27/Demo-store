import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, User, Heart, Menu, X, Phone, ChevronDown, LogOut, ShieldCheck, Package } from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import { useAuth } from '../contexts/AuthContext';
import supabase from '../lib/supabase';
import { apiGet } from '../lib/api';
import type { Category } from '../lib/types';

export default function Header() {
  const { cartCount, wishlist, toast } = useStore();
  const { user, profile, isAdmin, isReseller, loading } = useAuth();
  const [q, setQ] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const [cats, setCats] = useState<Category[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();
  const loc = useLocation();

  useEffect(() => {
    if (loading) return;
    let active = true;
    apiGet<Category[]>('/api/content?resource=categories')
      .then((d) => { if (active && Array.isArray(d)) setCats(d); })
      .catch(() => { /* categories are optional in the header */ });
    return () => { active = false; };
  }, [loading]);

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    navigate('/shop?search=' + encodeURIComponent(q));
    setSearchOpen(false);
  }
  async function logout() {
    await supabase.auth.signOut();
    setUserMenu(false);
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm">
      <div className="bg-navy text-white text-xs">
        <div className="max-w-7xl mx-auto px-4 py-1.5 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5"><Phone size={12} className="text-ambercta" /> 0801 234 5678 · Shop 12, Alaba Int'l Market, Lagos</span>
          <span className="hidden sm:block text-ambercta font-semibold">Original. Guaranteed. Delivered.</span>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
        <button className="lg:hidden p-1.5" onClick={() => setMenuOpen(v => !v)} aria-label="Menu">{menuOpen ? <X size={22} /> : <Menu size={22} />}</button>
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <span className="bg-navy text-white font-display font-extrabold rounded-xl px-2.5 py-1.5 text-lg">E<span className="text-ambercta">.</span></span>
          <span className="hidden sm:block leading-tight"><span className="block font-display font-extrabold text-navy text-[17px] tracking-tight">ESKIMI</span><span className="block text-[9px] font-bold text-brand tracking-[0.22em]">ELECTRONICS</span></span>
        </Link>
        <form onSubmit={submitSearch} className="hidden md:flex flex-1 max-w-xl mx-2">
          <div className="flex w-full rounded-xl border border-slate-200 overflow-hidden focus-within:border-brand">
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search CCTV cameras, inverters, cables..." className="flex-1 px-3.5 py-2 text-sm outline-none" />
            <button className="bg-navy text-white px-4 flex items-center" aria-label="Search"><Search size={17} /></button>
          </div>
        </form>
        <div className="ml-auto flex items-center gap-1.5">
          <button onClick={() => setSearchOpen(v => !v)} className="md:hidden p-2 rounded-xl hover:bg-slate-100" aria-label="Search"><Search size={20} /></button>
          <Link to="/shop" className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl hover:bg-slate-100 text-sm font-semibold text-navy"><Package size={18} /> Shop</Link>
          <Link to="/shop?wishlist=1" className="relative p-2 rounded-xl hover:bg-slate-100" aria-label="Wishlist">
            <Heart size={20} className="text-navy" />{wishlist.length > 0 && <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">{wishlist.length}</span>}
          </Link>
          <Link to="/cart" className="relative p-2 rounded-xl hover:bg-slate-100" aria-label="Cart">
            <ShoppingCart size={20} className="text-navy" />{cartCount > 0 && <span className="absolute -top-0.5 -right-0.5 bg-ambercta text-navy text-[10px] font-extrabold rounded-full w-4 h-4 flex items-center justify-center">{cartCount}</span>}
          </Link>
          <div className="relative">
            <button onClick={() => user ? setUserMenu(v => !v) : navigate('/login')} className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl hover:bg-slate-100 text-sm font-semibold text-navy">
              <User size={19} /><span className="hidden lg:inline">{user ? (profile?.name?.split(' ')[0] || 'Account') : 'Sign in'}</span><ChevronDown size={14} className="hidden lg:inline" />
            </button>
            {user && userMenu && (
              <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 text-sm" onMouseLeave={() => setUserMenu(false)}>
                <div className="px-4 py-1.5 text-xs text-slate-400 truncate">{user.email}</div>
                {isAdmin && <Link to="/admin" onClick={() => setUserMenu(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-slate-50 text-emerald-700 font-semibold"><ShieldCheck size={15} /> Admin Panel</Link>}
                {!isAdmin && isReseller && <Link to="/wholesale" onClick={() => setUserMenu(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-slate-50">Reseller Portal</Link>}
                <Link to="/account" onClick={() => setUserMenu(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-slate-50">My Account</Link>
                <Link to="/account?tab=orders" onClick={() => setUserMenu(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-slate-50">My Orders</Link>
                <Link to="/track" onClick={() => setUserMenu(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-slate-50">Track Order</Link>
                <button onClick={logout} className="flex w-full items-center gap-2 px-4 py-2 hover:bg-slate-50 text-red-600"><LogOut size={15} /> Sign out</button>
              </div>
            )}
          </div>
        </div>
      </div>
      {searchOpen && (
        <form onSubmit={submitSearch} className="md:hidden px-4 pb-3">
          <div className="flex w-full rounded-xl border border-slate-200 overflow-hidden">
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search products..." className="flex-1 px-3 py-2 text-sm outline-none" />
            <button className="bg-navy text-white px-4"><Search size={17} /></button>
          </div>
        </form>
      )}
      <nav className="hidden lg:block border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 text-sm font-semibold text-navy">
          <Link to="/shop" className={`px-3 py-2.5 hover:text-brand ${loc.pathname === '/shop' ? 'text-brand' : ''}`}>All Products</Link>
          {cats.slice(0, 6).map(c => (
            <Link key={c.id} to={`/shop?category=${c.id}`} className="px-3 py-2.5 hover:text-brand">{c.name}</Link>
          ))}
          <Link to="/shop?flag=hot" className="px-3 py-2.5 text-red-600 hover:text-red-700">Hot Deals</Link>
          <Link to="/services" className="px-3 py-2.5 hover:text-brand">Installation Services</Link>
          <Link to="/wholesale" className="px-3 py-2.5 hover:text-brand">Wholesale</Link>
          <Link to="/contact" className="px-3 py-2.5 hover:text-brand">Contact</Link>
        </div>
      </nav>
      {menuOpen && (
        <div className="lg:hidden border-t border-slate-100 bg-white px-4 py-3 space-y-1 text-sm font-semibold text-navy max-h-[70vh] overflow-auto">
          <Link to="/shop" onClick={() => setMenuOpen(false)} className="block py-2">All Products</Link>
          {cats.map(c => <Link key={c.id} to={`/shop?category=${c.id}`} onClick={() => setMenuOpen(false)} className="block py-2 text-slate-600">{c.name}</Link>)}
          <Link to="/shop?flag=hot" onClick={() => setMenuOpen(false)} className="block py-2 text-red-600">Hot Deals</Link>
          <Link to="/services" onClick={() => setMenuOpen(false)} className="block py-2">Installation Services</Link>
          <Link to="/wholesale" onClick={() => setMenuOpen(false)} className="block py-2">Wholesale / Resellers</Link>
          <Link to="/track" onClick={() => setMenuOpen(false)} className="block py-2">Track Order</Link>
          <Link to="/contact" onClick={() => setMenuOpen(false)} className="block py-2">Contact</Link>
        </div>
      )}
      {toast && <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[60] bg-navy text-white text-sm font-semibold px-5 py-3 rounded-2xl shadow-2xl">{toast}</div>}
    </header>
  );
}
