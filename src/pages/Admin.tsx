import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { LayoutDashboard, Package, ShoppingBag, Tag, Truck, MessageSquareQuote, Users, Settings as SettingsIcon, LogOut, Plus, Trash2, Pencil, Printer, Check, X, Star, Upload, Image as ImageIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import supabase from '../lib/supabase';
import { apiGet, apiPost, apiPut, apiDelete } from '../lib/api';
import { formatNaira, waLink, slugify } from '../lib/format';

const STATUSES = ['Pending', 'Confirmed', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled'];
const inp = "w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white";
const lbl = "block text-xs font-bold text-slate-500 uppercase tracking-wide";

function Field({ label, children }: any) { return <label className="block">{label && <span className={lbl}>{label}</span>}<span className="block mt-1">{children}</span></label>; }

async function uploadImage(file: File): Promise<string> {
  const base64: string = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(file); });
  const d = await apiPost('/api/upload', { fileName: file.name, fileBase64: base64, contentType: file.type });
  return d.url;
}

export default function Admin() {
  const { user, profile, loading, isAdmin } = useAuth();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]); const [cats, setCats] = useState<any[]>([]); const [brands, setBrands] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]); const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(true);
  const [toast, setToast] = useState('');
  function showToast(m: string) { setToast(m); setTimeout(() => setToast(''), 3000); }
  async function loadAll() {
    setBusy(true); setErr('');
    try {
      const [s, p, c, b, o] = await Promise.all([
        apiGet('/api/admin-stats').catch(() => null),
        apiGet('/api/products?limit=100&page=1'),
        apiGet('/api/content?resource=categories'),
        apiGet('/api/content?resource=brands'),
        apiGet('/api/orders?limit=100'),
      ]);
      setStats(s); setProducts(p.items || []); setCats(Array.isArray(c) ? c : []); setBrands(Array.isArray(b) ? b : []); setOrders(Array.isArray(o) ? o : []);
    } catch (e: any) { setErr(e.message || 'Could not load admin data'); }
    finally { setBusy(false); }
  }
  useEffect(() => { if (isAdmin) loadAll(); }, [isAdmin]);
  const filteredOrders = useMemo(() => orderStatusFilter ? orders.filter((o: any) => o.status === orderStatusFilter) : orders, [orders, orderStatusFilter]);
  if (loading) return <main className="max-w-5xl mx-auto px-4 py-16"><div className="h-72 skeleton rounded-3xl" /></main>;
  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <main className="max-w-3xl mx-auto px-4 py-16 text-center"><h1 className="font-display text-2xl font-extrabold text-navy">Admin access only</h1><p className="text-slate-500 mt-2 text-sm">Signed in as {user.email} (role: {profile?.role || 'customer'}). Only Owner/Staff accounts can open /admin. Ask an administrator to promote your profile.</p><div className="flex gap-2 justify-center mt-5"><Link to="/account" className="bg-navy text-white font-bold px-5 py-3 rounded-xl">My Account</Link><button onClick={async () => { await supabase.auth.signOut(); }} className="border-2 border-slate-200 bg-white font-bold px-5 py-3 rounded-xl">Sign Out</button></div></main>;
  const isOwner = profile?.role === 'admin' || profile?.role === 'owner' || user.email === 'admin@eskimi.ng';
  const tabs = [
    { k: 'overview', label: 'Overview', icon: LayoutDashboard }, { k: 'products', label: 'Products', icon: Package }, { k: 'orders', label: `Orders${stats?.pendingOrders ? ` (${stats.pendingOrders})` : ''}`, icon: ShoppingBag }, { k: 'promotions', label: 'Promotions', icon: Tag }, { k: 'delivery', label: 'Delivery', icon: Truck }, { k: 'quotes', label: 'Quotes & Requests', icon: MessageSquareQuote }, { k: 'customers', label: 'Customers', icon: Users }, ...(isOwner ? [{ k: 'settings', label: 'Settings', icon: SettingsIcon }] : []),
  ];
  return (
    <main className="max-w-7xl mx-auto px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="font-display text-2xl sm:text-3xl font-extrabold text-navy">Admin Dashboard</h1><p className="text-sm text-slate-500">Eskimi Electronics · {profile?.name || user.email} · Role: <strong className="text-brand">{profile?.role || (user.email === 'admin@eskimi.ng' ? 'admin' : 'staff')}</strong>{!isOwner && ' (Staff view: revenue & settings hidden)'}</p></div>
        <div className="flex gap-2"><Link to="/shop" className="border-2 border-slate-200 bg-white font-bold px-4 py-2.5 rounded-xl text-sm">View Shop</Link><button onClick={async () => { await supabase.auth.signOut(); }} className="bg-navy text-white font-bold px-4 py-2.5 rounded-xl text-sm flex items-center gap-1.5"><LogOut size={16} /> Sign Out</button></div>
      </div>
      {err && <p className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 mt-4 text-sm font-semibold">{err} <button onClick={loadAll} className="underline font-bold">Retry</button></p>}
      {toast && <div className="fixed bottom-24 right-4 z-50 bg-navy text-white font-bold px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-2 fade-up"><Check className="text-emerald-400" size={18} />{toast}</div>}
      <div className="flex gap-2 mt-5 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((t: any) => <button key={t.k} onClick={() => setTab(t.k)} className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap ${tab === t.k ? 'bg-navy text-white' : 'bg-white border border-slate-200 text-slate-600'}`}><t.icon size={16} />{t.label}</button>)}
      </div>
      {busy ? <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6">{[1,2,3,4].map(i => <div key={i} className="h-28 skeleton rounded-2xl" />)}</div> : (
        <div className="mt-5 fade-up">
          {tab === 'overview' && <Overview stats={stats} products={products} reload={loadAll} showToast={showToast} canSeeRevenue={isOwner} go={(t: string) => setTab(t)} />}
          {tab === 'products' && <ProductsTab products={products} cats={cats} brands={brands} reload={loadAll} showToast={showToast} />}
          {tab === 'orders' && <OrdersTab orders={filteredOrders} allOrders={orders} filter={orderStatusFilter} setFilter={setOrderStatusFilter} reload={loadAll} showToast={showToast} />}
          {tab === 'promotions' && <PromotionsTab showToast={showToast} />}
          {tab === 'delivery' && <DeliveryTab showToast={showToast} />}
          {tab === 'quotes' && <QuotesTab showToast={showToast} />}
          {tab === 'customers' && <CustomersTab showToast={showToast} />}
          {tab === 'settings' && isOwner && <SettingsTab showToast={showToast} />}
        </div>
      )}
    </main>
  );
}

function Overview({ stats, products, reload, showToast, canSeeRevenue, go }: any) {
  if (!stats) return <p className="text-sm text-slate-500">Stats unavailable — check you are signed in as admin.</p>;
  const cards = [
    ...(canSeeRevenue ? [{ label: "Today's Revenue", value: formatNaira(stats.todayRevenue) }, { label: 'Total Revenue', value: formatNaira(stats.totalRevenue) }] : []),
    { label: "Today's Orders", value: stats.todayOrders }, { label: 'Pending Orders', value: stats.pendingOrders }, { label: 'Total Products', value: stats.totalProducts }, { label: 'Low Stock Alerts', value: stats.lowStockCount }, { label: 'New Quote Requests', value: stats.newQuotes },
  ];
  return <div>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{cards.map((c: any, i: number) => <div key={i} className="bg-white border border-slate-200 rounded-2xl p-4"><p className="text-xs font-bold text-slate-400 uppercase">{c.label}</p><p className="font-display text-2xl font-extrabold text-navy mt-1">{c.value}</p></div>)}</div>
    <div className="grid lg:grid-cols-2 gap-4 mt-4 items-start">
      <section className="bg-white border border-slate-200 rounded-2xl p-5"><div className="flex justify-between items-center"><h3 className="font-display font-bold text-navy">Recent Orders</h3><button onClick={() => go('orders')} className="text-sm font-bold text-brand">View all →</button></div>
        {(stats.recentOrders || []).length === 0 ? <p className="text-sm text-slate-500 mt-3">No orders yet. Place a test order from the shop!</p> : <ul className="mt-3 space-y-2.5 text-sm">{stats.recentOrders.map((o: any) => <li key={o.id} className="flex justify-between gap-2 border-b border-slate-50 pb-2 last:border-0"><span className="min-w-0"><strong className="text-navy">{o.order_number}</strong> <span className="text-slate-400">· {o.customer_name}</span><span className="block text-xs text-slate-400 truncate">{(o.items || []).map((i: any) => `${i.name} ×${i.qty}`).join(', ')}</span></span><span className="text-right shrink-0"><strong>{formatNaira(o.total)}</strong><span className="block text-[11px] font-bold text-brand">{o.status}</span></span></li>)}</ul>}</section>
      <div className="space-y-4">
        <section className="bg-white border border-slate-200 rounded-2xl p-5"><h3 className="font-display font-bold text-navy">Top Products (by units ordered)</h3>{(stats.topProducts || []).length === 0 ? <p className="text-sm text-slate-500 mt-2">No sales data yet — seeded demo orders will populate this.</p> : <ul className="mt-3 space-y-2 text-sm">{stats.topProducts.map((t: any, i: number) => <li key={i} className="flex justify-between"><span className="truncate pr-2">{i + 1}. {t.name}</span><strong>{t.qty} sold</strong></li>)}</ul>}</section>
        <section className="bg-red-50 border border-red-200 rounded-2xl p-5"><h3 className="font-display font-bold text-red-700">Low Stock (≤5 units)</h3>{(stats.lowStock || []).length === 0 ? <p className="text-sm text-slate-600 mt-2">All products adequately stocked.</p> : <ul className="mt-2 space-y-1.5 text-sm">{stats.lowStock.map((p: any) => <li key={p.id} className="flex justify-between gap-2"><span className="truncate">{p.name}</span><strong className="text-red-600 shrink-0">{p.stock} left</strong></li>)}</ul>}<button onClick={() => go('products')} className="mt-3 text-sm font-bold text-brand">Manage stock →</button></section>
      </div>
    </div>
    <button onClick={reload} className="mt-4 text-sm font-bold text-brand">↻ Refresh dashboard data</button><span className="hidden">{showToast}</span>
  </div>;
}

const emptyProduct = { name: '', slug: '', description: '', category_id: '', brand_id: '', price: '', old_price: '', wholesale_price: '', sku: '', stock: '', images: '', specs: '', warranty: '12 months warranty', featured: false, is_hot: false, is_new: false };

function ProductsTab({ products, cats, brands, reload, showToast }: any) {
  const [form, setForm] = useState<any>(emptyProduct); const [editingId, setEditingId] = useState<any>(null);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [q, setQ] = useState('');
  const [adjust, setAdjust] = useState<Record<string, string>>({}); const [uploading, setUploading] = useState(false);
  const filtered = products.filter((p: any) => !q || p.name.toLowerCase().includes(q.toLowerCase()) || (p.sku || '').toLowerCase().includes(q.toLowerCase()));
  function set(k: string, v: any) { setForm((f: any) => ({ ...f, [k]: v })); }
  function startEdit(p: any) { setEditingId(p.id); setForm({ name: p.name, slug: p.slug, description: p.description || '', category_id: String(p.category_id || ''), brand_id: String(p.brand_id || ''), price: String(p.price), old_price: p.old_price ? String(p.old_price) : '', wholesale_price: p.wholesale_price ? String(p.wholesale_price) : '', sku: p.sku || '', stock: String(p.stock), images: (p.images || []).join('\n'), specs: JSON.stringify(p.specs || {}, null, 1), warranty: p.warranty || '', featured: !!p.featured, is_hot: !!p.is_hot, is_new: !!p.is_new }); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function reset() { setForm(emptyProduct); setEditingId(null); setErr(''); }
  async function onUpload(e: any) { const file = e.target.files?.[0]; if (!file) return; setUploading(true); try { const url = await uploadImage(file); set('images', form.images ? form.images + '\n' + url : url); showToast('Image uploaded to Supabase storage'); } catch (er: any) { setErr('Upload failed: ' + er.message); } finally { setUploading(false); } }
  function exportCsv() {
    const rows = [['name','slug','sku','price','old_price','wholesale_price','stock','category_id','brand_id'], ...products.map((p: any) => [p.name, p.slug, p.sku, p.price, p.old_price || '', p.wholesale_price || '', p.stock, p.category_id || '', p.brand_id || ''])];
    const csv = rows.map((r: any) => r.map((x: any) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'eskimi-products.csv'; a.click();
  }
  async function submit(e: any) {
    e.preventDefault(); setErr('');
    if (!form.name.trim()) { setErr('Product name is required'); return; }
    if (!form.price || Number(form.price) <= 0) { setErr('Enter a valid price in Naira'); return; }
    let specs: any = {}; try { specs = form.specs.trim() ? JSON.parse(form.specs) : {}; } catch { setErr('Specs must be valid JSON, e.g. {"Channels":"4"} — or leave blank.'); return; }
    setBusy(true);
    const payload: any = { name: form.name, slug: form.slug || slugify(form.name), description: form.description, category_id: form.category_id ? Number(form.category_id) : null, brand_id: form.brand_id ? Number(form.brand_id) : null, price: Number(form.price), old_price: form.old_price ? Number(form.old_price) : null, wholesale_price: form.wholesale_price ? Number(form.wholesale_price) : null, sku: form.sku || undefined, stock: Number(form.stock || 0), images: form.images.split('\n').map((s: string) => s.trim()).filter(Boolean), specs, warranty: form.warranty, featured: form.featured, is_hot: form.is_hot, is_new: form.is_new };
    try {
      if (editingId) await apiPut('/api/products', { id: editingId, ...payload }); else await apiPost('/api/products', payload);
      showToast(editingId ? 'Product updated' : 'Product added'); reset(); await reload();
    } catch (er: any) { setErr(er.message); } finally { setBusy(false); }
  }
  async function del(p: any) { if (!confirm(`Delete “${p.name}”? This cannot be undone.`)) return; try { await apiDelete('/api/products', { id: p.id }); showToast('Product deleted'); await reload(); } catch (e: any) { setErr(e.message); } }
  async function adjustStock(p: any) { const d = Number(adjust[p.id]); if (!d) { setErr('Enter a +/- quantity to adjust stock'); return; } try { await apiPut('/api/products', { id: p.id, stockDelta: d, reason: 'Manual adjustment in Admin', stockDeltaConfirm: true }); showToast('Stock adjusted'); await reload(); } catch (e: any) { if (String(e.message).includes('stockDelta')) { /* fallback direct set */ try { await apiPut('/api/products', { id: p.id, stock: Math.max(0, Number(p.stock) + d) }); showToast('Stock updated'); await reload(); } catch (e2: any) { setErr(e2.message); } } else setErr(e.message); } }
  return <div className="grid xl:grid-cols-[420px_1fr] gap-5 items-start">
    <form onSubmit={submit} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 xl:sticky xl:top-36">
      <h3 className="font-display font-extrabold text-navy text-lg flex items-center gap-2">{editingId ? <Pencil size={18} /> : <Plus size={18} />} {editingId ? 'Edit Product' : 'Add Product'}</h3>
      {err && <p className="text-sm bg-red-50 border border-red-200 text-red-700 rounded-xl px-3 py-2.5 font-semibold">{err}</p>}
      <Field label="Product Name *"><input value={form.name} onChange={e => set('name', e.target.value)} className={inp} placeholder="e.g. Hikvision 4-Channel 2MP CCTV Kit" /></Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Category"><select value={form.category_id} onChange={e => set('category_id', e.target.value)} className={inp}><option value="">Select…</option>{cats.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Brand"><select value={form.brand_id} onChange={e => set('brand_id', e.target.value)} className={inp}><option value="">Select…</option>{brands.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Field label="Price ₦ *"><input type="number" value={form.price} onChange={e => set('price', e.target.value)} className={inp} placeholder="185000" /></Field>
        <Field label="Old Price ₦"><input type="number" value={form.old_price} onChange={e => set('old_price', e.target.value)} className={inp} placeholder="230000" /></Field>
        <Field label="Wholesale ₦"><input type="number" value={form.wholesale_price} onChange={e => set('wholesale_price', e.target.value)} className={inp} placeholder="Reseller" /></Field>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label="SKU"><input value={form.sku} onChange={e => set('sku', e.target.value)} className={inp} placeholder="Auto if blank" /></Field>
        <Field label="Stock"><input type="number" value={form.stock} onChange={e => set('stock', e.target.value)} className={inp} placeholder="20" /></Field>
      </div>
      <Field label="Description"><textarea value={form.description} onChange={e => set('description', e.target.value)} rows={3} className={inp} /></Field>
      <Field label="Image URLs (one per line)"><textarea value={form.images} onChange={e => set('images', e.target.value)} rows={3} className={inp} placeholder="https://…" /></Field>
      <div><label className="inline-flex items-center gap-2 text-sm font-semibold text-brand cursor-pointer"><Upload size={16} /> {uploading ? 'Uploading…' : 'Upload image to cloud storage'}<input type="file" accept="image/*" className="hidden" onChange={onUpload} /></label><span className="text-xs text-slate-400 block mt-0.5">or paste URLs above. Uploaded files go to Supabase bucket “eskimi-images”.</span></div>
      <Field label="Specs JSON"><textarea value={form.specs} onChange={e => set('specs', e.target.value)} rows={3} className={inp + ' font-mono text-xs'} placeholder={'{"Channels":"4","Resolution":"2MP"}'} /></Field>
      <Field label="Warranty Text"><input value={form.warranty} onChange={e => set('warranty', e.target.value)} className={inp} /></Field>
      <div className="flex gap-4 text-sm font-semibold text-slate-600 flex-wrap">
        <label className="flex gap-1.5 items-center cursor-pointer"><input type="checkbox" checked={form.featured} onChange={e => set('featured', e.target.checked)} className="accent-[#1D6FFF]" /> Featured</label>
        <label className="flex gap-1.5 items-center cursor-pointer"><input type="checkbox" checked={form.is_hot} onChange={e => set('is_hot', e.target.checked)} className="accent-[#1D6FFF]" /> Hot Deal</label>
        <label className="flex gap-1.5 items-center cursor-pointer"><input type="checkbox" checked={form.is_new} onChange={e => set('is_new', e.target.checked)} className="accent-[#1D6FFF]" /> New</label>
      </div>
      <div className="flex gap-2">
        <button disabled={busy} className="flex-1 bg-brand text-white font-extrabold py-3 rounded-xl disabled:opacity-50">{busy ? 'Saving…' : editingId ? 'Save Changes' : 'Add Product'}</button>
        {editingId && <button type="button" onClick={reset} className="border-2 border-slate-200 font-bold px-4 rounded-xl">Cancel</button>}
      </div>
    </form>
    <section className="bg-white border border-slate-200 rounded-2xl p-4">
      <div className="flex flex-wrap gap-2 items-center justify-between"><h3 className="font-display font-bold text-navy">Products ({products.length})</h3><div className="flex gap-2"><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name/SKU…" className="border border-slate-300 rounded-xl px-3 py-2 text-sm" /><button onClick={exportCsv} className="bg-navy text-white text-sm font-bold px-3.5 py-2 rounded-xl">Export CSV</button></div></div>
      <p className="text-xs text-slate-400 mt-1.5">CSV import: use Export CSV as template, edit in Excel, then ask owner/dev to bulk-import — or add products one-by-one here (live on store instantly).</p>
      <div className="divide-y divide-slate-100 mt-3 max-h-[720px] overflow-y-auto pr-1">{filtered.map((p: any) => (
        <div key={p.id} className="py-3 flex flex-wrap gap-3 items-center">
          <img src={(p.images && p.images[0]) || ''} alt="" className="w-12 h-12 rounded-lg object-cover bg-slate-100" />
          <div className="flex-1 min-w-[160px]"><p className="font-semibold text-navy text-sm leading-tight">{p.name} {p.is_hot && <span className="text-[10px] bg-red-600 text-white px-1.5 py-0.5 rounded-full font-bold">HOT</span>}{p.is_new && <span className="text-[10px] bg-emerald-600 text-white px-1.5 py-0.5 rounded-full font-bold ml-1">NEW</span>}</p><p className="text-xs text-slate-400">{p.sku} · {formatNaira(p.price)}{p.wholesale_price ? ` · WS ${formatNaira(p.wholesale_price)}` : ''} · <span className={Number(p.stock) <= 5 ? 'text-red-600 font-bold' : ''}>Stock {p.stock}</span></p></div>
          <div className="flex items-center gap-1.5"><input value={adjust[p.id] || ''} onChange={e => setAdjust({ ...adjust, [p.id]: e.target.value })} placeholder="±qty" className="w-16 border border-slate-200 rounded-lg px-2 py-1.5 text-xs" inputMode="numeric" /><button onClick={() => adjustStock(p)} className="text-xs font-bold bg-slate-100 px-2.5 py-1.5 rounded-lg">Adjust</button></div>
          <button onClick={() => startEdit(p)} className="p-2 text-brand" aria-label="Edit"><Pencil size={17} /></button>
          <button onClick={() => del(p)} className="p-2 text-red-500" aria-label="Delete"><Trash2 size={17} /></button>
        </div>))}{filtered.length === 0 && <p className="text-sm text-slate-500 py-6 text-center">No products match.</p>}</div>
    </section>
  </div>;
}

function OrdersTab({ orders, allOrders, filter, setFilter, reload, showToast }: any) {
  const [selected, setSelected] = useState<any>(null); const [notes, setNotes] = useState('');
  async function updateStatus(o: any, patch: any) { try { await apiPut('/api/orders', { id: o.id, ...patch }); showToast('Order updated'); await reload(); if (selected?.id === o.id) setSelected({ ...selected, ...patch }); } catch (e: any) { alert(e.message); } }
  function printInvoice(o: any) { setSelected(o); setTimeout(() => window.print(), 150); }
  return <div>
    <div className="flex flex-wrap gap-2 items-center mb-4"><h3 className="font-display font-bold text-navy mr-auto">Orders ({allOrders.length})</h3>
      <button onClick={() => setFilter('')} className={`px-3.5 py-2 rounded-xl text-sm font-bold ${!filter ? 'bg-navy text-white' : 'bg-white border border-slate-200'}`}>All</button>
      {STATUSES.map(s => <button key={s} onClick={() => setFilter(s)} className={`px-3.5 py-2 rounded-xl text-sm font-bold ${filter === s ? 'bg-brand text-white' : 'bg-white border border-slate-200'}`}>{s}</button>)}</div>
    <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
      {orders.length === 0 ? <p className="p-6 text-sm text-slate-500 text-center">No orders in this status.</p> : orders.map((o: any) => (
        <div key={o.id} className="p-4 flex flex-col xl:flex-row gap-3 xl:items-center">
          <div className="flex-1 min-w-0"><p className="font-bold text-navy">{o.order_number} <span className="text-xs text-slate-400 font-normal">· {new Date(o.created_at).toLocaleString('en-NG')}</span></p>
            <p className="text-sm text-slate-600 truncate">{o.customer_name} · {o.phone} · {(o.items || []).map((i: any) => `${i.name} ×${i.qty}`).join(', ')}</p>
            <p className="text-xs text-slate-400">{o.delivery_method === 'pickup' ? 'Pickup — Alaba' : `${o.address}, ${o.lga} ${o.state}`} · {o.payment_method} · {formatNaira(o.total)} ({o.payment_status}){o.coupon_code ? ` · Coupon ${o.coupon_code}` : ''}</p></div>
          <div className="flex flex-wrap gap-1.5 items-center shrink-0">
            <select value={o.status} onChange={e => updateStatus(o, { status: e.target.value })} className="border border-slate-300 rounded-lg px-2 py-2 text-sm font-semibold bg-white" aria-label="Order status">{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
            <select value={o.payment_status} onChange={e => updateStatus(o, { payment_status: e.target.value })} className="border border-slate-300 rounded-lg px-2 py-2 text-sm font-semibold bg-white" aria-label="Payment status"><option value="unpaid">Unpaid</option><option value="paid">Paid</option><option value="refunded">Refunded</option></select>
            <a href={waLink(`Hello ${o.customer_name}, update on your Eskimi order ${o.order_number}: status is now ${o.status}.`)} target="_blank" rel="noreferrer" className="bg-[#25D366] text-white text-xs font-bold px-3 py-2.5 rounded-lg">WhatsApp</a>
            <button onClick={() => { setSelected(o); setNotes(o.notes || ''); }} className="text-xs font-bold bg-slate-100 px-3 py-2.5 rounded-lg">Details</button>
            <button onClick={() => printInvoice(o)} className="text-xs font-bold bg-navy text-white px-3 py-2.5 rounded-lg flex items-center gap-1"><Printer size={13} /> Invoice</button>
          </div>
        </div>))}
    </div>
    {selected && <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-navy/70" onClick={() => setSelected(null)}><div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 fade-up" onClick={e => e.stopPropagation()}>
      <div className="flex justify-between items-start"><h3 className="font-display text-xl font-extrabold text-navy">Order {selected.order_number}</h3><button onClick={() => setSelected(null)} aria-label="Close"><X /></button></div>
      <dl className="text-sm mt-3 space-y-1.5"><div className="flex justify-between"><dt className="text-slate-500">Customer</dt><dd className="font-semibold">{selected.customer_name} · {selected.phone} · {selected.email}</dd></div><div className="flex justify-between"><dt className="text-slate-500">Delivery</dt><dd className="text-right">{selected.delivery_method === 'pickup' ? 'Pickup — Alaba Shop' : `${selected.address}, ${selected.lga} ${selected.state}`}</dd></div><div className="flex justify-between"><dt className="text-slate-500">Payment</dt><dd>{selected.payment_method} · {selected.payment_status}</dd></div></dl>
      <ul className="mt-3 text-sm space-y-1.5 border-t border-slate-100 pt-3">{(selected.items || []).map((i: any, idx: number) => <li key={idx} className="flex justify-between"><span>{i.name} ×{i.qty}</span><strong>{formatNaira(Number(i.price) * Number(i.qty))}</strong></li>)}</ul>
      <p className="text-sm mt-2 text-right">Subtotal {formatNaira(selected.subtotal)} · Delivery {formatNaira(selected.delivery_fee)} · Discount {formatNaira(selected.discount)} · <strong className="text-navy">Total {formatNaira(selected.total)}</strong></p>
      <label className="block text-sm font-semibold text-slate-600 mt-4">Internal notes<textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} className={inp} /></label>
      <div className="flex gap-2 mt-3 flex-wrap"><button onClick={async () => { await updateStatus(selected, { notes }); showToast('Notes saved'); }} className="bg-brand text-white font-bold px-4 py-2.5 rounded-xl text-sm">Save Notes</button><button onClick={() => printInvoice(selected)} className="bg-navy text-white font-bold px-4 py-2.5 rounded-xl text-sm flex items-center gap-1.5"><Printer size={15} /> Print Invoice / Packing Slip</button><a href={waLink(`Hello ${selected.customer_name}, your Eskimi order ${selected.order_number} is ${selected.status}.`)} target="_blank" rel="noreferrer" className="bg-[#25D366] text-white font-bold px-4 py-2.5 rounded-xl text-sm">WhatsApp Customer</a></div>
    </div></div>}
    <PrintInvoice order={selected} />
  </div>;
}

function PrintInvoice({ order }: any) {
  if (!order) return null;
  return <div className="print-area" style={{ padding: '24px', fontFamily: 'sans-serif' }}><h1 style={{ fontSize: 24, fontWeight: 800 }}>ESKIMI ELECTRONICS</h1><p>Shop 12, Alaba International Market, Lagos · 0801 234 5678 · sales@eskimielectronics.ng</p><h2 style={{ marginTop: 18 }}>INVOICE / PACKING SLIP — {order.order_number}</h2><p>Customer: {order.customer_name} ({order.phone})<br />Address: {order.delivery_method === 'pickup' ? 'Pickup at shop' : `${order.address}, ${order.lga} ${order.state}`}<br />Date: {new Date(order.created_at).toLocaleString('en-NG')} · Status: {order.status} · Payment: {order.payment_method} ({order.payment_status})</p><table style={{ width: '100%', marginTop: 16, borderCollapse: 'collapse' }}><thead><tr><th style={{ textAlign: 'left', borderBottom: '1px solid #333', padding: 6 }}>Item</th><th style={{ borderBottom: '1px solid #333', padding: 6 }}>Qty</th><th style={{ borderBottom: '1px solid #333', padding: 6 }}>Price</th><th style={{ borderBottom: '1px solid #333', padding: 6, textAlign: 'right' }}>Amount</th></tr></thead><tbody>{(order.items || []).map((i: any, idx: number) => <tr key={idx}><td style={{ padding: 6 }}>{i.name}</td><td style={{ padding: 6, textAlign: 'center' }}>{i.qty}</td><td style={{ padding: 6, textAlign: 'center' }}>₦{Number(i.price).toLocaleString()}</td><td style={{ padding: 6, textAlign: 'right' }}>₦{(Number(i.price) * Number(i.qty)).toLocaleString()}</td></tr>)}</tbody></table><p style={{ textAlign: 'right', marginTop: 10 }}>Subtotal ₦{Number(order.subtotal).toLocaleString()} · Delivery ₦{Number(order.delivery_fee).toLocaleString()} · Discount ₦{Number(order.discount).toLocaleString()}<br /><strong>Total ₦{Number(order.total).toLocaleString()}</strong></p><p style={{ marginTop: 20, fontSize: 12 }}>Original. Guaranteed. Delivered. Thank you for shopping with Eskimi Electronics.</p></div>;
}

function PromotionsTab({ showToast }: any) {
  const [coupons, setCoupons] = useState<any[]>([]); const [slides, setSlides] = useState<any[]>([]); const [reviews, setReviews] = useState<any[]>([]);
  const [cf, setCf] = useState({ code: '', discount_type: 'fixed', discount_value: '', min_order: '', expires_at: '' });
  const [sf, setSf] = useState({ headline: '', subtext: '', image: '', button_text: 'Shop Now', button_link: '/shop', sort_order: '' });
  async function load() { try { setCoupons(await apiGet('/api/content?resource=coupons')); } catch {} try { setSlides(await apiGet('/api/content?resource=hero&all=1')); } catch {} try { setReviews(await apiGet('/api/reviews?all=1')); } catch {} }
  useEffect(() => { load(); }, []);
  async function addCoupon(e: any) { e.preventDefault(); try { await apiPost('/api/content?resource=coupons', { code: cf.code.toUpperCase(), discount_type: cf.discount_type, discount_value: Number(cf.discount_value), min_order: Number(cf.min_order || 0), expires_at: cf.expires_at || null, active: true }); showToast('Coupon created'); setCf({ code: '', discount_type: 'fixed', discount_value: '', min_order: '', expires_at: '' }); load(); } catch (er: any) { alert(er.message); } }
  async function updateCoupon(c: any, patch: any) { try { await apiPut('/api/content?resource=coupons', { id: c.id, ...patch }); showToast('Coupon updated'); load(); } catch (e: any) { alert(e.message); } }
  async function addSlide(e: any) { e.preventDefault(); try { await apiPost('/api/content?resource=hero', { headline: sf.headline, subtext: sf.subtext, image: sf.image, button_text: sf.button_text, button_link: sf.button_link, sort_order: Number(sf.sort_order || slides.length + 1), active: true }); showToast('Hero slide added'); setSf({ headline: '', subtext: '', image: '', button_text: 'Shop Now', button_link: '/shop', sort_order: '' }); load(); } catch (er: any) { alert(er.message); } }
  async function delSlide(s: any) { if (!confirm('Delete this hero slide?')) return; try { await apiDelete('/api/content?resource=hero', { id: s.id }); showToast('Slide deleted'); load(); } catch (e: any) { alert(e.message); } }
  async function moderate(r: any, approved: boolean) { try { await apiPut('/api/reviews', { id: r.id, approved }); showToast(approved ? 'Review approved' : 'Review rejected'); load(); } catch (e: any) { alert(e.message); } }
  return <div className="grid lg:grid-cols-2 gap-5 items-start">
    <section className="bg-white border border-slate-200 rounded-2xl p-5"><h3 className="font-display font-bold text-navy text-lg">Coupons</h3>
      <ul className="mt-3 space-y-2.5">{coupons.map((c: any) => <li key={c.id} className="flex flex-wrap items-center gap-2 bg-slate-50 rounded-xl px-3 py-2.5 text-sm"><span className="font-mono font-extrabold text-navy">{c.code}</span><span>{c.discount_type === 'percent' ? c.discount_value + '%' : formatNaira(c.discount_value)} off {Number(c.min_order) > 0 && `≥ ${formatNaira(c.min_order)}`}</span><span className="text-xs text-slate-400">{c.expires_at ? `exp ${new Date(c.expires_at).toLocaleDateString('en-NG')}` : 'no expiry'}</span><span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${c.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>{c.active ? 'ACTIVE' : 'OFF'}</span><button onClick={() => updateCoupon(c, { active: !c.active })} className="ml-auto text-xs font-bold text-brand">{c.active ? 'Deactivate' : 'Activate'}</button></li>)}</ul>
      <form onSubmit={addCoupon} className="grid grid-cols-2 gap-2 mt-4"><Field label="Code"><input value={cf.code} onChange={e => setCf({ ...cf, code: e.target.value })} required className={inp} placeholder="WELCOME10" /></Field><Field label="Type"><select value={cf.discount_type} onChange={e => setCf({ ...cf, discount_type: e.target.value })} className={inp}><option value="fixed">Fixed ₦ off</option><option value="percent">Percent % off</option></select></Field><Field label="Value"><input type="number" value={cf.discount_value} onChange={e => setCf({ ...cf, discount_value: e.target.value })} required className={inp} /></Field><Field label="Min Order ₦"><input type="number" value={cf.min_order} onChange={e => setCf({ ...cf, min_order: e.target.value })} className={inp} placeholder="0" /></Field><Field label="Expires (optional)"><input type="date" value={cf.expires_at} onChange={e => setCf({ ...cf, expires_at: e.target.value })} className={inp} /></Field><button className="self-end bg-brand text-white font-bold py-2.5 rounded-xl text-sm h-fit">Add Coupon</button></form></section>
    <div className="space-y-5">
      <section className="bg-white border border-slate-200 rounded-2xl p-5"><h3 className="font-display font-bold text-navy text-lg">Homepage Hero Slides</h3>
        <ul className="mt-3 space-y-2">{slides.map((s: any) => <li key={s.id} className="flex gap-2 items-center bg-slate-50 rounded-xl px-3 py-2 text-sm"><img src={s.image} alt="" className="w-14 h-10 object-cover rounded-lg" /><span className="flex-1 min-w-0"><strong className="block truncate text-navy">{s.headline}</strong><span className="text-xs text-slate-400">#{s.sort_order} · {s.button_text} → {s.button_link}</span></span><button onClick={() => delSlide(s)} className="text-red-500 p-1" aria-label="Delete slide"><Trash2 size={16} /></button></li>)}</ul>
        <form onSubmit={addSlide} className="space-y-2 mt-4"><Field label="Headline"><input value={sf.headline} onChange={e => setSf({ ...sf, headline: e.target.value })} required className={inp} /></Field><Field label="Subtext"><input value={sf.subtext} onChange={e => setSf({ ...sf, subtext: e.target.value })} className={inp} /></Field><Field label="Image URL"><input value={sf.image} onChange={e => setSf({ ...sf, image: e.target.value })} required className={inp} placeholder="https://… (or upload via Products)" /></Field><div className="grid grid-cols-3 gap-2"><Field label="Button Text"><input value={sf.button_text} onChange={e => setSf({ ...sf, button_text: e.target.value })} className={inp} /></Field><Field label="Button Link"><input value={sf.button_link} onChange={e => setSf({ ...sf, button_link: e.target.value })} className={inp} /></Field><Field label="Order"><input type="number" value={sf.sort_order} onChange={e => setSf({ ...sf, sort_order: e.target.value })} className={inp} /></Field></div><button className="bg-navy text-white font-bold px-4 py-2.5 rounded-xl text-sm">Add Slide</button></form></section>
      <section className="bg-white border border-slate-200 rounded-2xl p-5"><h3 className="font-display font-bold text-navy flex items-center gap-2"><Star size={18} className="text-ambercta" /> Review Moderation</h3>
        {reviews.length === 0 ? <p className="text-sm text-slate-500 mt-2">No reviews submitted yet.</p> : <ul className="mt-3 space-y-2.5 max-h-80 overflow-y-auto">{reviews.map((r: any) => <li key={r.id} className="bg-slate-50 rounded-xl px-3 py-2.5 text-sm"><p className="font-bold text-navy">{r.user_name} · {r.rating}★ {r.verified && <span className="text-emerald-600 text-xs">✓ Verified</span>} <span className={`ml-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${r.approved ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>{r.approved ? 'APPROVED' : 'PENDING'}</span></p><p className="text-slate-600 mt-0.5">{r.comment}</p><div className="flex gap-2 mt-1.5">{!r.approved && <button onClick={() => moderate(r, true)} className="text-xs font-bold bg-emerald-600 text-white px-2.5 py-1.5 rounded-lg">Approve</button>}{r.approved && <button onClick={() => moderate(r, false)} className="text-xs font-bold bg-slate-200 px-2.5 py-1.5 rounded-lg">Unapprove</button>}<button onClick={async () => { if (confirm('Delete review?')) { await apiDelete('/api/reviews', { id: r.id }); load(); } }} className="text-xs font-bold text-red-600">Delete</button></div></li>)}</ul>}</section>
    </div>
  </div>;
}

function DeliveryTab({ showToast }: any) {
  const [zones, setZones] = useState<any[]>([]); const [f, setF] = useState({ state: '', fee: '' });
  async function load() { try { setZones(await apiGet('/api/content?resource=delivery')); } catch {} }
  useEffect(() => { load(); }, []);
  async function add(e: any) { e.preventDefault(); try { await apiPost('/api/content?resource=delivery', { state: f.state, fee: Number(f.fee) }); showToast('Delivery zone saved'); setF({ state: '', fee: '' }); load(); } catch (er: any) { alert(er.message); } }
  async function edit(z: any) { const fee = prompt(`Delivery fee for ${z.state} (₦)`, String(z.fee)); if (!fee) return; try { await apiPut('/api/content?resource=delivery', { id: z.id, fee: Number(fee) }); showToast('Fee updated'); load(); } catch (e: any) { alert(e.message); } }
  async function del(z: any) { if (!confirm(`Remove ${z.state} zone? Default ₦7,000 will apply.`)) return; try { await apiDelete('/api/content?resource=delivery', { id: z.id }); load(); } catch (e: any) { alert(e.message); } }
  return <div className="grid lg:grid-cols-[1fr_380px] gap-5 items-start">
    <section className="bg-white border border-slate-200 rounded-2xl p-5"><h3 className="font-display font-bold text-navy">Delivery Fees by State</h3><p className="text-xs text-slate-400 mt-1">States without a zone use the default ₦7,000 (shown in checkout). Pickup at Alaba is always free. Free delivery threshold is set in Settings (default ₦500,000).</p>
      <ul className="mt-4 divide-y divide-slate-100">{zones.map((z: any) => <li key={z.id} className="py-3 flex items-center gap-3 text-sm"><span className="flex-1 font-semibold text-navy">{z.state}</span><span className="font-bold">{formatNaira(z.fee)}</span><button onClick={() => edit(z)} className="text-brand font-bold text-xs bg-blue-50 px-2.5 py-1.5 rounded-lg">Edit Fee</button><button onClick={() => del(z)} className="text-red-500 p-1" aria-label="Delete zone"><Trash2 size={16} /></button></li>)}</ul></section>
    <form onSubmit={add} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"><h3 className="font-display font-bold text-navy">Add / Update Zone</h3><Field label="State"><input value={f.state} onChange={e => setF({ ...f, state: e.target.value })} required className={inp} placeholder="e.g. Enugu" /></Field><Field label="Fee ₦"><input type="number" value={f.fee} onChange={e => setF({ ...f, fee: e.target.value })} required className={inp} placeholder="7000" /></Field><p className="text-xs text-slate-400">To update an existing state, add it here with the new fee, or use Edit Fee in the list.</p><button className="bg-brand text-white font-bold px-4 py-2.5 rounded-xl text-sm w-full">Save Zone</button></form>
  </div>;
}

function QuotesTab({ showToast }: any) {
  const [quotes, setQuotes] = useState<any[]>([]); const [filter, setFilter] = useState('');
  async function load() { try { setQuotes(await apiGet('/api/quotes')); } catch {} }
  useEffect(() => { load(); }, []);
  const shown = filter ? quotes.filter((q: any) => q.type === filter) : quotes;
  async function setStatus(q: any, status: string) { try { await apiPut('/api/quotes', { id: q.id, status }); showToast('Request updated'); load(); } catch (e: any) { alert(e.message); } }
  const types = [...new Set(quotes.map((q: any) => q.type))];
  return <div><div className="flex flex-wrap gap-2 mb-4"><button onClick={() => setFilter('')} className={`px-3.5 py-2 rounded-xl text-sm font-bold ${!filter ? 'bg-navy text-white' : 'bg-white border border-slate-200'}`}>All ({quotes.length})</button>{types.map((t: any) => <button key={t} onClick={() => setFilter(t)} className={`px-3.5 py-2 rounded-xl text-sm font-bold ${filter === t ? 'bg-brand text-white' : 'bg-white border border-slate-200'}`}>{t}</button>)}</div>
    <div className="space-y-3">{shown.length === 0 ? <p className="bg-white border border-slate-200 rounded-2xl p-6 text-sm text-slate-500 text-center">No requests yet. Wholesale quotes, installation bookings and newsletter signups will appear here.</p> : shown.map((q: any) => <div key={q.id} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-3"><div className="flex-1 min-w-0"><p className="font-bold text-navy">{q.name} {q.business && <span className="text-slate-400 font-normal">· {q.business}</span>} <span className="text-[11px] bg-blue-50 text-brand font-bold px-2 py-0.5 rounded-full">{q.type}</span> <span className="text-[11px] bg-slate-100 font-bold px-2 py-0.5 rounded-full">{q.status}</span></p><p className="text-sm text-slate-600 mt-1">{q.items_needed} {q.quantity && `· Qty: ${q.quantity}`}</p>{q.message && <p className="text-sm text-slate-500 mt-0.5">{q.message}</p>}<p className="text-xs text-slate-400 mt-1">{q.phone} {q.email && `· ${q.email}`} · {new Date(q.created_at).toLocaleString('en-NG')}</p></div>
      <div className="flex flex-wrap gap-1.5 shrink-0 items-start"><a href={waLink(`Hello ${q.name}, regarding your ${q.type} request to Eskimi Electronics (${q.items_needed || 'enquiry'}):`)} target="_blank" rel="noreferrer" className="bg-[#25D366] text-white text-xs font-bold px-3 py-2.5 rounded-lg">WhatsApp</a><select value={q.status} onChange={e => setStatus(q, e.target.value)} className="border border-slate-300 rounded-lg px-2 py-2 text-xs font-bold bg-white" aria-label="Status"><option>New</option><option>Contacted</option><option>Quoted</option><option>Done</option></select></div></div>)}</div></div>;
}

function CustomersTab({ showToast }: any) {
  const [customers, setCustomers] = useState<any[]>([]);
  async function load() { try { setCustomers(await apiGet('/api/profiles?list=customers')); } catch {} }
  useEffect(() => { load(); }, []);
  async function approve(c: any, approveIt: boolean) { try { await apiPut('/api/profiles', { id: c.id, email: c.email, role: approveIt ? 'reseller' : 'customer', reseller_approved: approveIt, reseller_requested: approveIt ? true : c.reseller_requested }); showToast(approveIt ? 'Reseller approved — wholesale prices unlocked' : 'Reseller approval revoked'); load(); } catch (e: any) { alert(e.message); } }
  async function setRole(c: any, role: string) { try { await apiPut('/api/profiles', { id: c.id, email: c.email, role }); showToast('Role updated'); load(); } catch (e: any) { alert(e.message); } }
  return <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden"><div className="p-4 border-b border-slate-100"><h3 className="font-display font-bold text-navy">Customers & Resellers ({customers.length})</h3><p className="text-xs text-slate-400 mt-0.5">Approve reseller requests here. Approved resellers instantly see wholesale prices in the shop.</p></div>
    {customers.length === 0 ? <p className="p-6 text-sm text-slate-500 text-center">No customer profiles yet — profiles are created when users register/sign in.</p> : <div className="overflow-x-auto"><table className="w-full text-sm min-w-[720px]"><thead><tr className="bg-slate-50 text-left text-xs text-slate-400 uppercase"><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Reseller</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{customers.map((c: any) => <tr key={c.id || c.email}><td className="px-4 py-3"><strong className="text-navy block">{c.name || '—'}</strong><span className="text-xs text-slate-400">{c.email}</span></td><td className="px-4 py-3">{c.phone || '—'}</td><td className="px-4 py-3"><span className="font-bold text-brand capitalize">{c.role}</span></td><td className="px-4 py-3">{c.reseller_approved ? <span className="bg-emerald-100 text-emerald-700 text-[11px] font-bold px-2 py-0.5 rounded-full">APPROVED</span> : c.reseller_requested ? <span className="bg-amber-100 text-amber-800 text-[11px] font-bold px-2 py-0.5 rounded-full">REQUESTED</span> : <span className="text-slate-300">—</span>}</td><td className="px-4 py-3 text-slate-400 text-xs">{c.created_at ? new Date(c.created_at).toLocaleDateString('en-NG') : '—'}</td><td className="px-4 py-3 whitespace-nowrap">{!c.reseller_approved ? <button onClick={() => approve(c, true)} className="bg-emerald-600 text-white text-xs font-bold px-3 py-2 rounded-lg mr-1.5">Approve Reseller</button> : <button onClick={() => approve(c, false)} className="bg-slate-100 text-xs font-bold px-3 py-2 rounded-lg mr-1.5">Revoke</button>}<select value={c.role} onChange={e => setRole(c, e.target.value)} className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-bold bg-white" aria-label="Set role"><option value="customer">customer</option><option value="reseller">reseller</option><option value="staff">staff</option><option value="admin">admin</option></select></td></tr>)}</tbody></table></div>}</div>;
}

function SettingsTab({ showToast }: any) {
  const [s, setS] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false);
  useEffect(() => { apiGet('/api/content?resource=settings').then(d => setS(d || {})).catch(() => {}); }, []);
  function set(k: string, v: string) { setS(prev => ({ ...prev, [k]: v })); }
  async function save(e: any, entries: [string, string][]) { e.preventDefault(); setBusy(true); try { for (const [k, v] of entries) await apiPost('/api/content?resource=settings', { key: k, value: v }); showToast('Settings saved'); } catch (er: any) { alert(er.message); } finally { setBusy(false); } }
  const inpLocal = inp;
  return <div className="grid lg:grid-cols-2 gap-5 items-start">
    <form onSubmit={e => save(e, [['store_name', s.store_name || ''], ['phone', s.phone || ''], ['whatsapp', s.whatsapp || ''], ['email', s.email || ''], ['address', s.address || ''], ['hours', s.hours || '']])} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"><h3 className="font-display font-bold text-navy">Store Details (Owner only)</h3>
      <Field label="Store Name"><input value={s.store_name || ''} onChange={e => set('store_name', e.target.value)} className={inpLocal} /></Field>
      <div className="grid grid-cols-2 gap-2"><Field label="Phone"><input value={s.phone || ''} onChange={e => set('phone', e.target.value)} className={inpLocal} /></Field><Field label="WhatsApp (234…)"><input value={s.whatsapp || ''} onChange={e => set('whatsapp', e.target.value)} className={inpLocal} placeholder="2348012345678" /></Field></div>
      <Field label="Email"><input value={s.email || ''} onChange={e => set('email', e.target.value)} className={inpLocal} /></Field>
      <Field label="Address"><textarea value={s.address || ''} onChange={e => set('address', e.target.value)} rows={2} className={inpLocal} /></Field>
      <Field label="Opening Hours"><input value={s.hours || ''} onChange={e => set('hours', e.target.value)} className={inpLocal} /></Field>
      <button disabled={busy} className="bg-brand text-white font-bold px-5 py-3 rounded-xl disabled:opacity-50">{busy ? 'Saving…' : 'Save Store Details'}</button></form>
    <div className="space-y-5">
      <form onSubmit={e => save(e, [['free_delivery_threshold', s.free_delivery_threshold || '500000']])} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"><h3 className="font-display font-bold text-navy">Delivery & Thresholds</h3><Field label="Free Delivery Threshold ₦"><input type="number" value={s.free_delivery_threshold || '500000'} onChange={e => set('free_delivery_threshold', e.target.value)} className={inpLocal} /></Field><p className="text-xs text-slate-400">Home delivery becomes FREE at/above this subtotal (after discount). Per-state fees are in the Delivery tab.</p><button disabled={busy} className="bg-navy text-white font-bold px-4 py-2.5 rounded-xl text-sm">Save Threshold</button></form>
      <form onSubmit={e => save(e, [['instagram', s.instagram || ''], ['facebook', s.facebook || ''], ['tiktok', s.tiktok || '']])} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"><h3 className="font-display font-bold text-navy">Social Links</h3><Field label="Instagram URL"><input value={s.instagram || ''} onChange={e => set('instagram', e.target.value)} className={inpLocal} placeholder="https://instagram.com/…" /></Field><Field label="Facebook URL"><input value={s.facebook || ''} onChange={e => set('facebook', e.target.value)} className={inpLocal} /></Field><Field label="TikTok URL"><input value={s.tiktok || ''} onChange={e => set('tiktok', e.target.value)} className={inpLocal} /></Field><button disabled={busy} className="bg-navy text-white font-bold px-4 py-2.5 rounded-xl text-sm">Save Social Links</button></form>
      <section className="bg-amber-50 border border-amber-200 rounded-2xl p-5 text-sm"><h3 className="font-display font-bold text-navy">Integrations (env vars — not stored in DB)</h3><ul className="list-disc ml-5 mt-2 space-y-1.5 text-slate-700"><li><code className="bg-white px-1 rounded">PAYSTACK_SECRET_KEY</code> — enables live Paystack card/USSD/transfer. Without it, checkout runs in demo mode.</li><li>Google Analytics / Meta Pixel: add your IDs in <code className="bg-white px-1 rounded">index.html</code>.</li><li>WhatsApp Order API (optional): click-to-chat links work now; API integration can be added later with a BSP key.</li><li>Logo & product images: upload in Products tab (Supabase storage).</li></ul></section>
    </div>
  </div>;
}
