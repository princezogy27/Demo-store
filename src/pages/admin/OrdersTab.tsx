import { useState } from 'react';
import { Printer, X } from 'lucide-react';
import { apiPut } from '../../lib/api';
import { formatNaira, waLink } from '../../lib/format';
import { errorMessage, type Order } from '../../lib/types';
import { STATUSES, inp, type ToastFn } from './shared';

export default function OrdersTab({ orders, allOrders, filter, setFilter, reload, showToast }: { orders: Order[]; allOrders: Order[]; filter: string; setFilter: (s: string) => void; reload: () => Promise<void>; showToast: ToastFn }) {
  const [selected, setSelected] = useState<Order | null>(null); const [notes, setNotes] = useState('');
  async function updateStatus(o: Order, patch: Partial<Order>) { try { await apiPut('/api/orders', { id: o.id, ...patch }); showToast('Order updated'); await reload(); if (selected?.id === o.id) setSelected({ ...selected, ...patch }); } catch (e) { alert(errorMessage(e)); } }
  function printInvoice(o: Order) { setSelected(o); setTimeout(() => window.print(), 150); }
  return <div>
    <div className="flex flex-wrap gap-2 items-center mb-4"><h3 className="font-display font-bold text-navy mr-auto">Orders ({allOrders.length})</h3>
      <button onClick={() => setFilter('')} className={`px-3.5 py-2 rounded-xl text-sm font-bold ${!filter ? 'bg-navy text-white' : 'bg-white border border-slate-200'}`}>All</button>
      {STATUSES.map(s => <button key={s} onClick={() => setFilter(s)} className={`px-3.5 py-2 rounded-xl text-sm font-bold ${filter === s ? 'bg-brand text-white' : 'bg-white border border-slate-200'}`}>{s}</button>)}</div>
    <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
      {orders.length === 0 ? <p className="p-6 text-sm text-slate-500 text-center">No orders in this status.</p> : orders.map((o) => (
        <div key={o.id} className="p-4 flex flex-col xl:flex-row gap-3 xl:items-center">
          <div className="flex-1 min-w-0"><p className="font-bold text-navy">{o.order_number} <span className="text-xs text-slate-400 font-normal">· {new Date(o.created_at).toLocaleString('en-NG')}</span></p>
            <p className="text-sm text-slate-600 truncate">{o.customer_name} · {o.phone} · {(o.items || []).map((i) => `${i.name} ×${i.qty}`).join(', ')}</p>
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
      <ul className="mt-3 text-sm space-y-1.5 border-t border-slate-100 pt-3">{(selected.items || []).map((i, idx) => <li key={idx} className="flex justify-between"><span>{i.name} ×{i.qty}</span><strong>{formatNaira(Number(i.price) * Number(i.qty))}</strong></li>)}</ul>
      <p className="text-sm mt-2 text-right">Subtotal {formatNaira(selected.subtotal)} · Delivery {formatNaira(selected.delivery_fee)} · Discount {formatNaira(selected.discount)} · <strong className="text-navy">Total {formatNaira(selected.total)}</strong></p>
      <label className="block text-sm font-semibold text-slate-600 mt-4">Internal notes<textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} className={inp} /></label>
      <div className="flex gap-2 mt-3 flex-wrap"><button onClick={async () => { await updateStatus(selected, { notes }); showToast('Notes saved'); }} className="bg-brand text-white font-bold px-4 py-2.5 rounded-xl text-sm">Save Notes</button><button onClick={() => printInvoice(selected)} className="bg-navy text-white font-bold px-4 py-2.5 rounded-xl text-sm flex items-center gap-1.5"><Printer size={15} /> Print Invoice / Packing Slip</button><a href={waLink(`Hello ${selected.customer_name}, your Eskimi order ${selected.order_number} is ${selected.status}.`)} target="_blank" rel="noreferrer" className="bg-[#25D366] text-white font-bold px-4 py-2.5 rounded-xl text-sm">WhatsApp Customer</a></div>
    </div></div>}
    <PrintInvoice order={selected} />
  </div>;
}

function PrintInvoice({ order }: { order: Order | null }) {
  if (!order) return null;
  return <div className="print-area" style={{ padding: '24px', fontFamily: 'sans-serif' }}><h1 style={{ fontSize: 24, fontWeight: 800 }}>ESKIMI ELECTRONICS</h1><p>Shop 12, Alaba International Market, Lagos · 0801 234 5678 · sales@eskimielectronics.ng</p><h2 style={{ marginTop: 18 }}>INVOICE / PACKING SLIP — {order.order_number}</h2><p>Customer: {order.customer_name} ({order.phone})<br />Address: {order.delivery_method === 'pickup' ? 'Pickup at shop' : `${order.address}, ${order.lga} ${order.state}`}<br />Date: {new Date(order.created_at).toLocaleString('en-NG')} · Status: {order.status} · Payment: {order.payment_method} ({order.payment_status})</p><table style={{ width: '100%', marginTop: 16, borderCollapse: 'collapse' }}><thead><tr><th style={{ textAlign: 'left', borderBottom: '1px solid #333', padding: 6 }}>Item</th><th style={{ borderBottom: '1px solid #333', padding: 6 }}>Qty</th><th style={{ borderBottom: '1px solid #333', padding: 6 }}>Price</th><th style={{ borderBottom: '1px solid #333', padding: 6, textAlign: 'right' }}>Amount</th></tr></thead><tbody>{(order.items || []).map((i, idx) => <tr key={idx}><td style={{ padding: 6 }}>{i.name}</td><td style={{ padding: 6, textAlign: 'center' }}>{i.qty}</td><td style={{ padding: 6, textAlign: 'center' }}>₦{Number(i.price).toLocaleString()}</td><td style={{ padding: 6, textAlign: 'right' }}>₦{(Number(i.price) * Number(i.qty)).toLocaleString()}</td></tr>)}</tbody></table><p style={{ textAlign: 'right', marginTop: 10 }}>Subtotal ₦{Number(order.subtotal).toLocaleString()} · Delivery ₦{Number(order.delivery_fee).toLocaleString()} · Discount ₦{Number(order.discount).toLocaleString()}<br /><strong>Total ₦{Number(order.total).toLocaleString()}</strong></p><p style={{ marginTop: 20, fontSize: 12 }}>Original. Guaranteed. Delivered. Thank you for shopping with Eskimi Electronics.</p></div>;
}
