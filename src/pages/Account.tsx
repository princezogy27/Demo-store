import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { LogOut, Package, Heart, User, MapPin, Store, BadgeCheck, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useStore } from '../contexts/StoreContext';
import supabase from '../lib/supabase';
import { apiGet, apiPost } from '../lib/api';
import { formatNaira } from '../lib/format';
import { errorMessage, type Address, type Order, type Product } from '../lib/types';
import ProductCard from '../components/ProductCard';

export default function Account() {
  const { user, profile, loading, isAdmin, isReseller } = useAuth();
  const { wishlist, toggleWishlist, showToast } = useStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'orders' | 'wishlist' | 'profile'>('orders');
  const [orders, setOrders] = useState<Order[]>([]); const [wishProducts, setWishProducts] = useState<Product[]>([]);
  const [busy, setBusy] = useState(true); const [err, setErr] = useState('');
  const [nameDraft, setNameDraft] = useState<string | null>(null); const [phoneDraft, setPhoneDraft] = useState<string | null>(null); const [msg, setMsg] = useState('');
  const name = nameDraft ?? profile?.name ?? '';
  const phone = phoneDraft ?? profile?.phone ?? '';
  const [addresses, setAddresses] = useState<Address[]>(() => { try { return JSON.parse(localStorage.getItem('eskimi-addresses') || '[]'); } catch { return []; } });
  const [addr, setAddr] = useState({ label: '', address: '', state: 'Lagos' });
  useEffect(() => {
    if (!user) return; let c = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBusy(true);
    (async () => {
      try {
        const ords = await apiGet<Order[]>(`/api/orders?email=${encodeURIComponent(user.email || '')}`); if (!c) setOrders(Array.isArray(ords) ? ords : []);
        if (wishlist.length) { const res: Product[] = []; for (const id of wishlist.slice(0, 12)) { try { res.push(await apiGet<Product>(`/api/products?id=${id}`)); } catch { /* skip missing product */ } } if (!c) setWishProducts(res.filter(Boolean)); }
        else if (!c) setWishProducts([]);
      } catch (e) { if (!c) setErr(errorMessage(e, 'Could not load your data.')); }
      finally { if (!c) setBusy(false); }
    })();
    return () => { c = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, wishlist.join(',')]);
  if (loading) return <main className="max-w-5xl mx-auto px-4 py-16"><div className="h-64 skeleton rounded-3xl" /></main>;
  if (!user) return <Navigate to="/login" replace />;
  async function logout() { await supabase.auth.signOut(); navigate('/'); }
  async function saveProfile(e: FormEvent) { e.preventDefault(); setMsg(''); try { await apiPost('/api/profiles', { name, phone }); showToast('Profile saved'); setMsg('Profile updated.'); } catch (er) { setMsg(errorMessage(er, 'Could not save your profile.')); } }
  async function requestReseller() { try { await apiPost('/api/profiles', { name, phone, reseller_requested: true }); showToast('Reseller request sent — admin will review'); setMsg('Reseller request sent. The owner will approve in Admin → Customers, after which wholesale prices will show automatically.'); } catch (e) { setMsg(errorMessage(e, 'Could not send your request.')); } }
  function addAddress(e: FormEvent) { e.preventDefault(); if (!addr.address.trim()) return; const next = [...addresses, addr]; setAddresses(next); localStorage.setItem('eskimi-addresses', JSON.stringify(next)); setAddr({ label: '', address: '', state: 'Lagos' }); }
  function delAddress(i: number) { const next = addresses.filter((_, x) => x !== i); setAddresses(next); localStorage.setItem('eskimi-addresses', JSON.stringify(next)); }
  return (
    <main className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <div><h1 className="font-display text-2xl sm:text-3xl font-extrabold text-navy">My Account</h1><p className="text-sm text-slate-500">{profile?.name || user.email} · {user.email} {isReseller && <span className="font-bold text-emerald-600">· Approved Reseller (wholesale prices active)</span>} {profile?.reseller_requested && !isReseller && <span className="text-amber-700 font-semibold">· Reseller request pending approval</span>}</p></div>
        <div className="flex gap-2">{isAdmin && <Link to="/admin" className="bg-red-600 text-white font-bold px-4 py-2.5 rounded-xl text-sm">Admin Dashboard</Link>}<button onClick={logout} className="border-2 border-slate-200 bg-white font-bold px-4 py-2.5 rounded-xl text-sm flex items-center gap-1.5"><LogOut size={16} /> Sign Out</button></div>
      </div>
      <div className="flex gap-2 mt-5 overflow-x-auto no-scrollbar">
        {[{ k: 'orders', label: 'Order History', icon: Package }, { k: 'wishlist', label: `Wishlist (${wishlist.length})`, icon: Heart }, { k: 'profile', label: 'Profile & Addresses', icon: User }].map((t) => (
          <button key={t.k} onClick={() => setTab(t.k as 'orders' | 'wishlist' | 'profile')} className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap ${tab === t.k ? 'bg-navy text-white' : 'bg-white border border-slate-200 text-slate-600'}`}><t.icon size={16} /> {t.label}</button>
        ))}
      </div>
      {err && <p className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 mt-4 text-sm font-semibold">{err}</p>}
      {tab === 'orders' && (
        <section className="mt-5">
          {busy ? <div className="space-y-3">{[1,2].map(i => <div key={i} className="h-28 skeleton rounded-2xl" />)}</div>
          : orders.length === 0 ? <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-10 text-center"><Package className="mx-auto text-slate-300" size={40} /><h2 className="font-display font-bold text-navy text-lg mt-3">No orders yet</h2><p className="text-sm text-slate-500 mt-1">Orders placed with {user.email} will appear here. Guest orders: use Track Order with number + phone.</p><Link to="/shop" className="inline-block mt-4 bg-brand text-white font-bold px-5 py-3 rounded-xl">Shop Now</Link></div>
          : <div className="space-y-3">{orders.map((o) => (
            <div key={o.id} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-3 sm:items-center">
              <div className="flex-1 min-w-0"><p className="font-display font-extrabold text-navy">{o.order_number} <span className="text-xs font-bold bg-blue-50 text-brand px-2 py-0.5 rounded-full ml-1">{o.status}</span> <span className="text-xs font-semibold text-slate-400">{o.payment_status}</span></p>
                <p className="text-sm text-slate-500 truncate mt-0.5">{(o.items || []).map((i) => `${i.name} ×${i.qty}`).join(', ')}</p>
                <p className="text-xs text-slate-400 mt-0.5">{new Date(o.created_at).toLocaleString('en-NG')} · {o.delivery_method === 'pickup' ? 'Pickup' : `${o.state}`} · {o.payment_method}</p></div>
              <div className="text-right shrink-0"><p className="font-display font-extrabold text-navy">{formatNaira(o.total)}</p><Link to={`/track?order=${o.order_number}&phone=${encodeURIComponent(o.phone || '')}`} className="text-sm font-bold text-brand">Track →</Link></div>
            </div>))}</div>}
        </section>
      )}
      {tab === 'wishlist' && (
        <section className="mt-5">
          {wishProducts.length === 0 ? <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-10 text-center text-sm text-slate-500">Tap the heart on any product to save it here. <Link to="/shop" className="text-brand font-bold">Browse shop →</Link></div>
            : <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{wishProducts.map((p) => <div key={p.id} className="relative"><ProductCard product={p} /><button onClick={() => toggleWishlist(p.id)} className="absolute top-12 right-2 bg-white shadow rounded-full p-1.5 text-red-500" aria-label="Remove from wishlist"><Trash2 size={15} /></button></div>)}</div>}
        </section>
      )}
      {tab === 'profile' && (
        <section className="grid lg:grid-cols-2 gap-5 mt-5 items-start">
          <form onSubmit={saveProfile} className="bg-white border border-slate-200 rounded-2xl p-5">
            <h3 className="font-display font-bold text-navy flex items-center gap-2"><User size={18} className="text-brand" /> Profile</h3>
            <label className="block text-sm font-semibold text-slate-600 mt-3">Full name<input value={name} onChange={e => setNameDraft(e.target.value)} className="mt-1 w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm" /></label>
            <label className="block text-sm font-semibold text-slate-600 mt-3">Phone / WhatsApp<input value={phone} onChange={e => setPhoneDraft(e.target.value)} className="mt-1 w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm" /></label>
            <label className="block text-sm font-semibold text-slate-600 mt-3">Email<input value={user.email} disabled className="mt-1 w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-2.5 text-sm text-slate-400" /></label>
            <p className="text-sm mt-3">Role: <strong className="text-brand">{profile?.role || 'customer'}</strong>{isReseller && <span className="text-emerald-600 font-bold"> · Reseller prices active</span>}</p>
            {msg && <p className="text-sm bg-blue-50 border border-blue-100 rounded-xl px-3 py-2.5 mt-3">{msg}</p>}
            <button className="mt-4 bg-brand text-white font-bold px-5 py-3 rounded-xl">Save Profile</button>
            {!isReseller && <div className="mt-5 border-t border-slate-100 pt-4"><p className="text-sm font-bold text-navy flex items-center gap-1.5"><Store size={16} className="text-brand" /> Are you a reseller / installer?</p><p className="text-sm text-slate-500 mt-1">Request reseller approval to see wholesale tier prices across the shop (minimum quantities may apply).</p><button type="button" onClick={requestReseller} className="mt-2 bg-ambercta text-navy font-bold px-4 py-2.5 rounded-xl text-sm">Request Reseller Approval</button></div>}
            {isReseller && <p className="mt-4 text-sm text-emerald-700 font-semibold flex items-center gap-1.5"><BadgeCheck size={16} /> Wholesale prices are now showing on all products for your account.</p>}
          </form>
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h3 className="font-display font-bold text-navy flex items-center gap-2"><MapPin size={18} className="text-brand" /> Saved Addresses</h3>
            <div className="space-y-2 mt-3">{addresses.length === 0 ? <p className="text-sm text-slate-500">No saved addresses yet (stored on this device).</p> : addresses.map((a, i) => <div key={i} className="flex justify-between gap-2 bg-slate-50 rounded-xl px-3 py-2.5 text-sm"><span><strong>{a.label || 'Address'}</strong> — {a.address}, {a.state}</span><button onClick={() => delAddress(i)} className="text-red-500 shrink-0" aria-label="Delete address"><Trash2 size={16} /></button></div>)}</div>
            <form onSubmit={addAddress} className="mt-4 space-y-2">
              <input value={addr.label} onChange={e => setAddr({ ...addr, label: e.target.value })} placeholder="Label e.g. Home / Office" className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm" />
              <input value={addr.address} onChange={e => setAddr({ ...addr, address: e.target.value })} required placeholder="Street address" className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm" />
              <input value={addr.state} onChange={e => setAddr({ ...addr, state: e.target.value })} placeholder="State" className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm" />
              <button className="bg-navy text-white font-bold px-4 py-2.5 rounded-xl text-sm">Add Address</button>
            </form>
          </div>
        </section>
      )}
    </main>
  );
}

export function WishlistPage() {
  const { wishlist, toggleWishlist } = useStore(); const [items, setItems] = useState<Product[]>([]); const [busy, setBusy] = useState(true);
  useEffect(() => {
    let c = false;
    (async () => { const res: Product[] = []; for (const id of wishlist) { try { res.push(await apiGet<Product>(`/api/products?id=${id}`)); } catch { /* skip missing product */ } } if (!c) { setItems(res.filter(Boolean)); setBusy(false); } })(); return () => { c = true; }; }, [wishlist]);
  return <main className="max-w-7xl mx-auto px-4 py-6"><h1 className="font-display text-2xl sm:text-3xl font-extrabold text-navy">My Wishlist ({wishlist.length})</h1>
    {busy ? <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">{[1,2,3,4].map(i => <div key={i} className="h-72 skeleton rounded-2xl" />)}</div>
    : items.length === 0 ? <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-10 text-center mt-6 text-sm text-slate-500">Nothing saved yet. Tap the heart on a product to save it. <Link to="/shop" className="text-brand font-bold">Browse shop →</Link></div>
    : <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">{items.map((p) => <div key={p.id} className="relative"><ProductCard product={p} /><button onClick={() => toggleWishlist(p.id)} className="absolute top-12 right-2 bg-white shadow rounded-full p-1.5 text-red-500" aria-label="Remove"><Trash2 size={15} /></button></div>)}</div>}
  </main>;
}

export function ComparePage() {
  const { compare, toggleCompare } = useStore(); const [items, setItems] = useState<Product[]>([]); const [busy, setBusy] = useState(true);
  useEffect(() => {
    let c = false;
    (async () => { const res: Product[] = []; for (const id of compare) { try { res.push(await apiGet<Product>(`/api/products?id=${id}`)); } catch { /* skip missing product */ } } if (!c) { setItems(res.filter(Boolean)); setBusy(false); } })(); return () => { c = true; }; }, [compare]);
  const compareRows: [string, (p: Product) => string][] = [['Price', (p) => formatNaira(p.price)], ['Brand', (p) => p.brands?.name || '—'], ['Rating', (p) => `${p.rating || 0} (${p.review_count || 0} reviews)`], ['Stock', (p) => Number(p.stock) > 0 ? `${p.stock} in stock` : 'Out of stock'], ['SKU', (p) => p.sku || '—'], ['Warranty', (p) => p.warranty || '—']];
  return <main className="max-w-6xl mx-auto px-4 py-6 overflow-x-auto"><h1 className="font-display text-2xl sm:text-3xl font-extrabold text-navy">Compare Products (max 3)</h1>
    {busy ? <div className="h-72 skeleton rounded-2xl mt-6" /> : items.length === 0 ? <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-10 text-center mt-6 text-sm text-slate-500">No products to compare yet. Use the compare icon on product cards (up to 3). <Link to="/shop" className="text-brand font-bold">Browse shop →</Link></div>
    : <div className="mt-6 bg-white border border-slate-200 rounded-2xl overflow-hidden min-w-[640px]"><table className="w-full text-sm"><thead><tr className="border-b border-slate-100">{items.map((p) => <th key={p.id} className="p-3 text-left align-top w-1/3"><img src={(p.images && p.images[0]) || ''} alt="" className="w-full h-36 object-cover rounded-xl mb-2" /><Link to={`/product/${p.slug}`} className="text-navy font-bold hover:text-brand">{p.name}</Link><div className="mt-2 flex gap-2"><button onClick={() => toggleCompare(p.id)} className="text-red-600 font-semibold text-xs">Remove</button><Link to={`/product/${p.slug}`} className="text-brand font-bold text-xs">View Product</Link></div></th>)}</tr></thead>
      <tbody>{(compareRows).map(([label, fn], i) => <tr key={label} className={i % 2 ? 'bg-slate-50' : ''}><td colSpan={items.length} className="p-0"><table className="w-full"><tbody><tr><td className="px-3 py-2 font-bold text-slate-400 w-28 align-top">{label}</td>{items.map((p) => <td key={p.id} className="px-3 py-2 text-slate-700 align-top">{fn(p)}</td>)}</tr></tbody></table></td></tr>)}</tbody></table></div>}
  </main>;
}
