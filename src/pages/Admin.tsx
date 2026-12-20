import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { LayoutDashboard, Package, ShoppingBag, Tag, Truck, MessageSquareQuote, Users, Settings as SettingsIcon, LogOut, Check } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import supabase from '../lib/supabase';
import { apiGet } from '../lib/api';
import { errorMessage, type AdminStats, type Brand, type Category, type Order, type Product } from '../lib/types';
import Overview from './admin/Overview';
import ProductsTab from './admin/ProductsTab';
import OrdersTab from './admin/OrdersTab';
import PromotionsTab from './admin/PromotionsTab';
import DeliveryTab from './admin/DeliveryTab';
import QuotesTab from './admin/QuotesTab';
import CustomersTab from './admin/CustomersTab';
import SettingsTab from './admin/SettingsTab';

export default function Admin() {
  const { user, profile, loading, isAdmin } = useAuth();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]); const [cats, setCats] = useState<Category[]>([]); const [brands, setBrands] = useState<Brand[]>([]);
  const [orders, setOrders] = useState<Order[]>([]); const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(true);
  const [toast, setToast] = useState('');
  function showToast(m: string) { setToast(m); setTimeout(() => setToast(''), 3000); }
  async function loadAll() {
    setBusy(true); setErr('');
    try {
      const [s, p, c, b, o] = await Promise.all([
        apiGet<AdminStats>('/api/admin-stats').catch(() => null),
        apiGet<{ items: Product[] }>('/api/products?limit=100&page=1'),
        apiGet<Category[]>('/api/content?resource=categories'),
        apiGet<Brand[]>('/api/content?resource=brands'),
        apiGet<Order[]>('/api/orders?limit=100'),
      ]);
      setStats(s); setProducts(p.items || []); setCats(Array.isArray(c) ? c : []); setBrands(Array.isArray(b) ? b : []); setOrders(Array.isArray(o) ? o : []);
    } catch (e) { setErr(errorMessage(e, 'Could not load admin data')); }
    finally { setBusy(false); }
  }
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (isAdmin) loadAll(); }, [isAdmin]);
  const filteredOrders = useMemo(() => orderStatusFilter ? orders.filter((o) => o.status === orderStatusFilter) : orders, [orders, orderStatusFilter]);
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
        {tabs.map((t) => <button key={t.k} onClick={() => setTab(t.k)} className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap ${tab === t.k ? 'bg-navy text-white' : 'bg-white border border-slate-200 text-slate-600'}`}><t.icon size={16} />{t.label}</button>)}
      </div>
      {busy ? <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6">{[1,2,3,4].map(i => <div key={i} className="h-28 skeleton rounded-2xl" />)}</div> : (
        <div className="mt-5 fade-up">
          {tab === 'overview' && <Overview stats={stats} reload={loadAll} canSeeRevenue={isOwner} go={(t: string) => setTab(t)} />}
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
