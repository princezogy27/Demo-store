import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Minus, Plus, Tag, ArrowRight, ShoppingCart, Truck } from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import { apiGet } from '../lib/api';
import { formatNaira, waLink } from '../lib/format';
import type { Coupon } from '../lib/types';

export default function Cart() {
  const { cart, setQty, removeFromCart, cartSubtotal, showToast } = useStore();
  const [couponInput, setCouponInput] = useState('');
  const [applied, setApplied] = useState<Coupon | null>(null);
  const [couponMsg, setCouponMsg] = useState('');
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  useEffect(() => { apiGet<Coupon[]>('/api/content?resource=coupons').then(d => Array.isArray(d) && setCoupons(d.filter(c => c.active))).catch(() => { /* coupons are optional */ }); }, []);
  const discount = applied ? (applied.discount_type === 'percent' ? Math.round(cartSubtotal * Number(applied.discount_value) / 100) : Math.min(Number(applied.discount_value), cartSubtotal)) : 0;
  async function applyCoupon(code?: string) {
    const c = (code || couponInput).trim().toUpperCase(); setCouponMsg('');
    if (!c) return;
    const found = coupons.find(x => x.code === c) || null;
    // Validate against live coupons fetched; if list empty, re-fetch
    let list = coupons;
    if (!found) { try { list = await apiGet<Coupon[]>('/api/content?resource=coupons'); setCoupons(list); } catch { /* keep the list we have */ } }
    const cp = (Array.isArray(list) ? list : []).find((x) => x.code === c && x.active);
    if (!cp) { setCouponMsg('Invalid or expired coupon code.'); setApplied(null); return; }
    if (cartSubtotal < Number(cp.min_order || 0)) { setCouponMsg(`This coupon needs a minimum order of ${formatNaira(cp.min_order)}.`); return; }
    if (cp.expires_at && new Date(cp.expires_at) < new Date()) { setCouponMsg('This coupon has expired.'); return; }
    setApplied(cp); setCouponInput(c); setCouponMsg(`Coupon ${c} applied — ${cp.discount_type === 'percent' ? cp.discount_value + '%' : formatNaira(cp.discount_value)} off! Final discount confirmed at checkout.`); showToast('Coupon applied');
  }
  const waMsg = cart.length ? `Hello Eskimi Electronics, I want to order:\n${cart.map((i) => `- ${i.name} x${i.qty} (${formatNaira(i.price * i.qty)})`).join('\n')}\nSubtotal: ${formatNaira(cartSubtotal)}` : 'Hello Eskimi';
  return (
    <main className="max-w-6xl mx-auto px-4 py-6">
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-navy">Your Cart ({cart.reduce((s, i) => s + i.qty, 0)} items)</h1>
      {cart.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-10 text-center mt-6">
          <ShoppingCart className="mx-auto text-slate-300" size={48} />
          <h2 className="font-display font-bold text-navy text-xl mt-3">Your cart is empty</h2>
          <p className="text-sm text-slate-500 mt-1">Add genuine electronics — CCTV kits, power solutions, cables and more. Your cart is saved on this device even as a guest.</p>
          <Link to="/shop" className="inline-block mt-5 bg-brand text-white font-bold px-6 py-3 rounded-xl">Start Shopping</Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[1fr_360px] gap-6 mt-6 items-start">
          <div className="space-y-3">
            {cart.map((i) => (
              <div key={i.id} className="bg-white border border-slate-200 rounded-2xl p-3 flex gap-3">
                <Link to={`/product/${i.slug}`} className="shrink-0"><img src={i.image} alt={i.name} loading="lazy" className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl object-cover bg-slate-100" /></Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/product/${i.slug}`} className="font-semibold text-navy leading-snug line-clamp-2 hover:text-brand">{i.name}</Link>
                  <p className="text-sm text-slate-500 mt-0.5">{formatNaira(i.price)} each</p>
                  <div className="flex items-center gap-3 mt-2 flex-wrap">
                    <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden">
                      <button onClick={() => setQty(i.id, i.qty - 1)} className="px-2.5 py-1.5 hover:bg-slate-50" aria-label="Decrease"><Minus size={14} /></button>
                      <span className="min-w-8 text-center text-sm font-bold">{i.qty}</span>
                      <button onClick={() => setQty(i.id, i.qty + 1)} className="px-2.5 py-1.5 hover:bg-slate-50" aria-label="Increase"><Plus size={14} /></button>
                    </div>
                    <button onClick={() => removeFromCart(i.id)} className="text-red-600 text-sm font-semibold flex items-center gap-1"><Trash2 size={15} /> Remove</button>
                    <span className="ml-auto font-display font-extrabold text-navy">{formatNaira(i.price * i.qty)}</span>
                  </div>
                </div>
              </div>
            ))}
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <label className="font-bold text-navy text-sm flex items-center gap-2"><Tag size={16} className="text-brand" /> Have a coupon code?</label>
              <div className="flex gap-2 mt-2">
                <input value={couponInput} onChange={e => setCouponInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && applyCoupon()} placeholder="e.g. ESKIMI5K" className="flex-1 border border-slate-300 rounded-xl px-3 py-2.5 text-sm uppercase" />
                <button onClick={() => applyCoupon()} className="bg-navy text-white font-bold px-4 rounded-xl text-sm">Apply</button>
              </div>
              {coupons.length > 0 && <p className="text-xs text-slate-500 mt-2">Available: {coupons.map((c) => <button key={c.code} onClick={() => applyCoupon(c.code)} className="font-bold text-brand underline mx-0.5">{c.code}</button>)}</p>}
              {couponMsg && <p className={`text-sm mt-2 rounded-lg px-3 py-2 ${applied ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`} role="status">{couponMsg}</p>}
            </div>
          </div>
          <aside className="bg-white border border-slate-200 rounded-2xl p-5 sticky top-36">
            <h2 className="font-display font-extrabold text-navy text-lg">Order Summary</h2>
            <dl className="text-sm mt-4 space-y-2.5">
              <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd className="font-semibold">{formatNaira(cartSubtotal)}</dd></div>
              {discount > 0 && <div className="flex justify-between text-emerald-600"><dt>Coupon discount{applied ? ` (${applied.code})` : ''}</dt><dd className="font-semibold">−{formatNaira(discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-slate-500">Delivery</dt><dd className="font-semibold text-slate-500">Calculated at checkout</dd></div>
            </dl>
            <p className="flex gap-1.5 text-xs text-slate-500 bg-slate-50 rounded-xl p-3 mt-4"><Truck size={15} className="text-brand shrink-0 mt-0.5" /> Lagos delivery ₦2,000 · Free delivery on orders over ₦500,000 · Pickup at Alaba shop is free. Exact fee confirmed at checkout by state.</p>
            <div className="border-t border-slate-100 mt-4 pt-3 flex justify-between"><span className="font-bold text-navy">Est. total before delivery</span><span className="font-display font-extrabold text-navy text-lg">{formatNaira(cartSubtotal - discount)}</span></div>
            <Link to="/checkout" state={{ couponCode: applied?.code || '' }} className="mt-4 w-full bg-ambercta hover:bg-yellow-400 text-navy font-extrabold py-3.5 rounded-xl flex items-center justify-center gap-2">Proceed to Checkout <ArrowRight size={18} /></Link>
            <a href={waLink(waMsg)} target="_blank" rel="noreferrer" className="mt-2 w-full bg-[#25D366] text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2">Order via WhatsApp</a>
            <Link to="/shop" className="block text-center text-sm font-semibold text-brand mt-3">Continue shopping</Link>
          </aside>
        </div>
      )}
    </main>
  );
}
