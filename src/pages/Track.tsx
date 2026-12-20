import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { PackageSearch, CheckCircle2 } from 'lucide-react';
import { apiGet } from '../lib/api';
import { formatNaira, waLink } from '../lib/format';
import { errorMessage, type Order } from '../lib/types';

const STEPS = ['Pending', 'Confirmed', 'Packed', 'Out for Delivery', 'Delivered'];
export default function Track() {
  const [params] = useSearchParams();
  const [num, setNum] = useState(params.get('order') || '');
  const [phone, setPhone] = useState(params.get('phone') || '');
  const [order, setOrder] = useState<Order | null>(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function track(e?: FormEvent) { e?.preventDefault(); setErr(''); setOrder(null); if (!num.trim() || !phone.trim()) { setErr('Enter both order number and phone number used at checkout.'); return; } setBusy(true); try { const o = await apiGet<Order>(`/api/orders?orderNumber=${encodeURIComponent(num.trim())}&phone=${encodeURIComponent(phone.trim())}`); setOrder(o); } catch (er) { setErr(errorMessage(er, 'Order not found. Check the number and phone.')); } finally { setBusy(false); } }
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (params.get('order') && params.get('phone')) track(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <main className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-navy flex items-center gap-2"><PackageSearch className="text-brand" /> Track Your Order</h1>
      <p className="text-sm text-slate-500 mt-1">Enter the order number from your confirmation (e.g. ESK-2026-123456) and the phone number you ordered with.</p>
      <form onSubmit={track} className="bg-white border border-slate-200 rounded-2xl p-5 mt-5 space-y-3">
        <div><label className="text-sm font-semibold text-slate-600">Order Number *<input value={num} onChange={e => setNum(e.target.value)} placeholder="ESK-2026-______" className="mt-1 w-full border border-slate-300 rounded-xl px-3 py-3 text-sm uppercase font-mono" /></label></div>
        <div><label className="text-sm font-semibold text-slate-600">Phone Number *<input value={phone} onChange={e => setPhone(e.target.value)} placeholder="0801 234 5678" inputMode="tel" className="mt-1 w-full border border-slate-300 rounded-xl px-3 py-3 text-sm" /></label></div>
        {err && <p className="bg-red-50 border border-red-200 text-red-700 text-sm font-semibold rounded-xl px-4 py-3" role="alert">{err}</p>}
        <button disabled={busy} className="w-full bg-brand hover:bg-branddark text-white font-extrabold py-3.5 rounded-xl disabled:opacity-50">{busy ? 'Tracking…' : 'Track Order'}</button>
        <p className="text-xs text-slate-400 text-center">Demo try: order <button type="button" onClick={() => { setNum('ESK-2026-1001'); setPhone('08012345678'); }} className="font-bold text-brand underline">ESK-2026-1001 / 08012345678</button></p>
      </form>
      {order && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 mt-5 fade-up">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-display font-extrabold text-navy">Order {order.order_number}</h2><span className={`text-xs font-extrabold px-2.5 py-1 rounded-full ${order.status === 'Cancelled' ? 'bg-red-100 text-red-700' : order.status === 'Delivered' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-brand'}`}>{order.status.toUpperCase()}</span></div>
          {order.status !== 'Cancelled' ? (
            <div className="mt-5 flex">{STEPS.map((s, i) => { const cur = STEPS.indexOf(order.status); const active = cur >= i; return <div key={s} className="flex-1 text-center relative"><span className={`mx-auto w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold relative z-10 ${active ? 'bg-brand text-white' : 'bg-slate-200 text-slate-500'}`}>{active && cur >= i ? <CheckCircle2 size={16} /> : i + 1}</span><span className="block text-[10px] sm:text-xs mt-1.5 font-semibold text-slate-500 leading-tight">{s}</span>{i < STEPS.length - 1 && <span className={`absolute top-4 left-[65%] right-[-35%] h-1 rounded ${cur > i ? 'bg-brand' : 'bg-slate-200'}`} />}</div>; })}</div>
          ) : <p className="text-sm text-red-600 font-semibold mt-3">This order was cancelled. Please contact us on WhatsApp if you need help re-ordering.</p>}
          <dl className="text-sm mt-5 space-y-1.5 border-t border-slate-100 pt-4">
            <div className="flex justify-between"><dt className="text-slate-500">Customer</dt><dd className="font-semibold">{order.customer_name}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Items</dt><dd className="text-right">{(order.items || []).map((i) => `${i.name} ×${i.qty}`).join(', ')}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Total</dt><dd className="font-extrabold text-navy">{formatNaira(order.total)} ({order.payment_status})</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Delivery to</dt><dd className="text-right">{order.delivery_method === 'pickup' ? 'Pickup — Alaba Shop' : `${order.address}, ${order.lga} ${order.state}`}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Ordered</dt><dd>{new Date(order.created_at).toLocaleString('en-NG')}</dd></div>
          </dl>
          <a href={waLink(`Hello Eskimi, please update me on order ${order.order_number}.`)} target="_blank" rel="noreferrer" className="mt-4 inline-flex bg-[#25D366] text-white font-bold px-5 py-3 rounded-xl">Ask on WhatsApp</a>
          <Link to="/shop" className="ml-2 inline-flex border-2 border-slate-200 font-bold px-5 py-3 rounded-xl">Shop More</Link>
        </div>
      )}
    </main>
  );
}
