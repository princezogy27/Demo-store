import { formatNaira } from '../../lib/format';
import type { AdminStats } from '../../lib/types';

export default function Overview({ stats, reload, canSeeRevenue, go }: { stats: AdminStats | null; reload: () => void; canSeeRevenue: boolean; go: (t: string) => void }) {
  if (!stats) return <p className="text-sm text-slate-500">Stats unavailable — check you are signed in as admin.</p>;
  const cards: { label: string; value: string | number }[] = [
    ...(canSeeRevenue ? [{ label: "Today's Revenue", value: formatNaira(stats.todayRevenue) }, { label: 'Total Revenue', value: formatNaira(stats.totalRevenue) }] : []),
    { label: "Today's Orders", value: stats.todayOrders }, { label: 'Pending Orders', value: stats.pendingOrders }, { label: 'Total Products', value: stats.totalProducts }, { label: 'Low Stock Alerts', value: stats.lowStockCount }, { label: 'New Quote Requests', value: stats.newQuotes },
  ];
  return <div>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{cards.map((c, i) => <div key={i} className="bg-white border border-slate-200 rounded-2xl p-4"><p className="text-xs font-bold text-slate-400 uppercase">{c.label}</p><p className="font-display text-2xl font-extrabold text-navy mt-1">{c.value}</p></div>)}</div>
    <div className="grid lg:grid-cols-2 gap-4 mt-4 items-start">
      <section className="bg-white border border-slate-200 rounded-2xl p-5"><div className="flex justify-between items-center"><h3 className="font-display font-bold text-navy">Recent Orders</h3><button onClick={() => go('orders')} className="text-sm font-bold text-brand">View all →</button></div>
        {(stats.recentOrders || []).length === 0 ? <p className="text-sm text-slate-500 mt-3">No orders yet. Place a test order from the shop!</p> : <ul className="mt-3 space-y-2.5 text-sm">{stats.recentOrders.map((o) => <li key={o.id} className="flex justify-between gap-2 border-b border-slate-50 pb-2 last:border-0"><span className="min-w-0"><strong className="text-navy">{o.order_number}</strong> <span className="text-slate-400">· {o.customer_name}</span><span className="block text-xs text-slate-400 truncate">{(o.items || []).map((i) => `${i.name} ×${i.qty}`).join(', ')}</span></span><span className="text-right shrink-0"><strong>{formatNaira(o.total)}</strong><span className="block text-[11px] font-bold text-brand">{o.status}</span></span></li>)}</ul>}</section>
      <div className="space-y-4">
        <section className="bg-white border border-slate-200 rounded-2xl p-5"><h3 className="font-display font-bold text-navy">Top Products (by units ordered)</h3>{(stats.topProducts || []).length === 0 ? <p className="text-sm text-slate-500 mt-2">No sales data yet — seeded demo orders will populate this.</p> : <ul className="mt-3 space-y-2 text-sm">{stats.topProducts.map((t, i) => <li key={i} className="flex justify-between"><span className="truncate pr-2">{i + 1}. {t.name}</span><strong>{t.qty} sold</strong></li>)}</ul>}</section>
        <section className="bg-red-50 border border-red-200 rounded-2xl p-5"><h3 className="font-display font-bold text-red-700">Low Stock (≤5 units)</h3>{(stats.lowStock || []).length === 0 ? <p className="text-sm text-slate-600 mt-2">All products adequately stocked.</p> : <ul className="mt-2 space-y-1.5 text-sm">{stats.lowStock.map((p) => <li key={p.id} className="flex justify-between gap-2"><span className="truncate">{p.name}</span><strong className="text-red-600 shrink-0">{p.stock} left</strong></li>)}</ul>}<button onClick={() => go('products')} className="mt-3 text-sm font-bold text-brand">Manage stock →</button></section>
      </div>
    </div>
    <button onClick={reload} className="mt-4 text-sm font-bold text-brand">↻ Refresh dashboard data</button>  </div>;
}
