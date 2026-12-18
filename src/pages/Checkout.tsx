import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CreditCard, Banknote, MessageCircle, Store, Truck, ShieldCheck, Lock, CheckCircle2 } from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import { useAuth } from '../contexts/AuthContext';
import { apiGet, apiPost } from '../lib/api';
import { formatNaira, waLink, NIGERIAN_STATES } from '../lib/format';

export default function Checkout() {
  const { cart, cartSubtotal, clearCart } = useStore();
  const { user } = useAuth();
  const navigate = useNavigate(); const loc = useLocation();
  const preselectCoupon = (loc.state as any)?.couponCode || '';
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', state: 'Lagos', lga: '', notes: '' });
  const [consent, setConsent] = useState(true);
  const [deliveryMethod, setDeliveryMethod] = useState<'home' | 'pickup'>('home');
  const [paymentMethod, setPaymentMethod] = useState<'paystack' | 'pod' | 'whatsapp'>('paystack');
  const [couponCode, setCouponCode] = useState(preselectCoupon);
  const [zones, setZones] = useState<any[]>([]); const [coupons, setCoupons] = useState<any[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false); const [globalErr, setGlobalErr] = useState('');
  const [payModal, setPayModal] = useState<any>(null);
  useEffect(() => { if (user) setForm(f => ({ ...f, email: user.email || f.email, name: f.name || user.user_metadata?.name || '' })); }, [user]);
  useEffect(() => { apiGet('/api/content?resource=delivery').then(d => Array.isArray(d) && setZones(d)).catch(() => {}); apiGet('/api/content?resource=coupons').then(d => Array.isArray(d) && setCoupons(d)).catch(() => {}); }, []);
  const zoneFee = useMemo(() => { const z = zones.find((x: any) => x.state?.toLowerCase() === form.state.toLowerCase()); return z ? Number(z.fee) : 7000; }, [zones, form.state]);
  const coupon = useMemo(() => coupons.find((c: any) => c.code === couponCode.trim().toUpperCase() && c.active) || null, [coupons, couponCode]);
  const discount = coupon && cartSubtotal >= Number(coupon.min_order || 0) ? (coupon.discount_type === 'percent' ? Math.round(cartSubtotal * Number(coupon.discount_value) / 100) : Math.min(Number(coupon.discount_value), cartSubtotal)) : 0;
  const deliveryFee = deliveryMethod === 'pickup' ? 0 : (cartSubtotal - discount >= 500000 ? 0 : zoneFee);
  const total = cartSubtotal - discount + deliveryFee;
  function set(k: string, v: string) { setForm(f => ({ ...f, [k]: v })); setErrors(e => ({ ...e, [k]: '' })); }
  function validate() {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Full name is required';
    if (!form.phone.trim() || form.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a valid phone number (10+ digits)';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email or leave blank';
    if (deliveryMethod === 'home' && !form.address.trim()) e.address = 'Delivery address is required for home delivery';
    if (!form.state) e.state = 'Select your state';
    if (!consent) e.consent = 'Please accept to place your order';
    setErrors(e); return Object.keys(e).length === 0;
  }
  async function placeOrder() {
    setGlobalErr(''); if (!validate()) return;
    if (cart.length === 0) { setGlobalErr('Your cart is empty.'); return; }
    setBusy(true);
    try {
      const order = await apiPost('/api/orders', { ...form, items: cart.map((i: any) => ({ productId: i.id, qty: i.qty })), couponCode: coupon ? coupon.code : '', deliveryMethod, paymentMethod });
      clearCart();
      if (paymentMethod === 'paystack') {
        const init = await apiPost('/api/paystack', { action: 'initialize', email: form.email || 'customer@eskimi.ng', amount: order.total, orderNumber: order.order_number });
        if (init.authorization_url) { window.location.href = init.authorization_url; return; }
        setPayModal({ order, init }); return;
      }
      navigate(`/confirmation/${order.order_number}`, { state: { order } });
    } catch (err: any) { setGlobalErr(err.message || 'Could not place order. Please try again or order on WhatsApp.'); }
    finally { setBusy(false); }
  }
  async function confirmDemoPayment() {
    try { await apiPost('/api/paystack', { action: 'verify', reference: payModal.init.reference, orderNumber: payModal.order.order_number }); } catch {}
    const o = payModal.order; setPayModal(null); navigate(`/confirmation/${o.order_number}`, { state: { order: o, paidDemo: true } });
  }
  const fieldErr = (k: string) => errors[k] ? <p className="text-xs text-red-600 font-semibold mt-1">{errors[k]}</p> : null;
  const podAllowed = ['Lagos', 'Ogun', 'Oyo', 'FCT - Abuja'].includes(form.state);
  if (cart.length === 0 && !payModal) return (
    <main className="max-w-3xl mx-auto px-4 py-16 text-center"><h1 className="font-display text-2xl font-extrabold text-navy">Your cart is empty</h1><p className="text-slate-500 mt-2 text-sm">Add products before checkout.</p><Link to="/shop" className="inline-block mt-5 bg-brand text-white font-bold px-6 py-3 rounded-xl">Shop Electronics</Link></main>
  );
  return (
    <main className="max-w-6xl mx-auto px-4 py-6">
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-navy flex items-center gap-2"><Lock className="text-brand" /> Secure Checkout</h1>
      <p className="text-sm text-slate-500 mt-1">Guest checkout allowed · Prices & fees are recalculated server-side · Paystack card/USSD, bank transfer, Pay on Delivery (selected areas) or WhatsApp.</p>
      {globalErr && <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 mt-4 text-sm font-semibold" role="alert">{globalErr}</div>}
      <div className="grid lg:grid-cols-[1fr_380px] gap-6 mt-6 items-start">
        <div className="space-y-5">
          <section className="bg-white border border-slate-200 rounded-2xl p-5">
            <h2 className="font-display font-extrabold text-navy">1. Your Details</h2>
            <div className="grid sm:grid-cols-2 gap-3 mt-3">
              <div><label className="text-sm font-semibold text-slate-600">Full name *<input value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Adaeze Okafor" className="mt-1 w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm" autoComplete="name" /></label>{fieldErr('name')}</div>
              <div><label className="text-sm font-semibold text-slate-600">Phone (WhatsApp) *<input value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="0801 234 5678" inputMode="tel" className="mt-1 w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm" autoComplete="tel" /></label>{fieldErr('phone')}</div>
              <div className="sm:col-span-2"><label className="text-sm font-semibold text-slate-600">Email (for receipt & tracking)<input value={form.email} onChange={e => set('email', e.target.value)} placeholder="you@example.com" type="email" className="mt-1 w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm" autoComplete="email" /></label>{fieldErr('email')}<p className="text-xs text-slate-400 mt-1">{user ? `Signed in as ${user.email}` : 'Tip: create an account after ordering to track in My Account.'}</p></div>
            </div>
          </section>
          <section className="bg-white border border-slate-200 rounded-2xl p-5">
            <h2 className="font-display font-extrabold text-navy">2. Delivery</h2>
            <div className="grid sm:grid-cols-2 gap-2 mt-3">
              <button onClick={() => setDeliveryMethod('home')} className={`border-2 rounded-2xl p-3.5 text-left ${deliveryMethod === 'home' ? 'border-brand bg-blue-50' : 'border-slate-200'}`}><span className="flex items-center gap-2 font-bold text-navy"><Truck size={17} className="text-brand" /> Home Delivery</span><span className="block text-xs text-slate-500 mt-1">{form.state}: {deliveryFee === 0 && deliveryMethod === 'home' ? 'FREE (threshold reached)' : formatNaira(zoneFee)} · 1–4 working days</span></button>
              <button onClick={() => setDeliveryMethod('pickup')} className={`border-2 rounded-2xl p-3.5 text-left ${deliveryMethod === 'pickup' ? 'border-brand bg-blue-50' : 'border-slate-200'}`}><span className="flex items-center gap-2 font-bold text-navy"><Store size={17} className="text-brand" /> Pickup at Alaba Shop</span><span className="block text-xs text-slate-500 mt-1">Free · Shop 12, Alaba International Market, Lagos</span></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 mt-3">
              <div><label className="text-sm font-semibold text-slate-600">State *<select value={form.state} onChange={e => set('state', e.target.value)} className="mt-1 w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white">{NIGERIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}</select></label>{fieldErr('state')}</div>
              <div><label className="text-sm font-semibold text-slate-600">LGA / Area<input value={form.lga} onChange={e => set('lga', e.target.value)} placeholder="e.g. Ikeja / Lekki Phase 1" className="mt-1 w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm" /></label></div>
              <div className="sm:col-span-2"><label className="text-sm font-semibold text-slate-600">Delivery address {deliveryMethod === 'home' && '*'}<textarea value={form.address} onChange={e => set('address', e.target.value)} rows={2} placeholder={deliveryMethod === 'pickup' ? 'Not needed for pickup (optional note)' : 'House, street, nearest landmark…'} className="mt-1 w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm" /></label>{fieldErr('address')}</div>
              <div className="sm:col-span-2"><label className="text-sm font-semibold text-slate-600">Order notes<textarea value={form.notes} onChange={e => set('notes', e.target.value)} rows={2} placeholder="Installation needed? Preferred delivery time?" className="mt-1 w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm" /></label></div>
            </div>
          </section>
          <section className="bg-white border border-slate-200 rounded-2xl p-5">
            <h2 className="font-display font-extrabold text-navy">3. Payment</h2>
            <div className="space-y-2 mt-3">
              <button onClick={() => setPaymentMethod('paystack')} className={`w-full border-2 rounded-2xl p-3.5 text-left ${paymentMethod === 'paystack' ? 'border-brand bg-blue-50' : 'border-slate-200'}`}><span className="flex items-center gap-2 font-bold text-navy"><CreditCard size={17} className="text-brand" /> Paystack — Card, Bank Transfer or USSD</span><span className="block text-xs text-slate-500 mt-0.5">Secure payment by Paystack. Order marked paid only after server-side verification. Bank transfer details shown by Paystack.</span></button>
              <button disabled={!podAllowed} onClick={() => setPaymentMethod('pod')} className={`w-full border-2 rounded-2xl p-3.5 text-left disabled:opacity-50 ${paymentMethod === 'pod' ? 'border-brand bg-blue-50' : 'border-slate-200'}`}><span className="flex items-center gap-2 font-bold text-navy"><Banknote size={17} className="text-brand" /> Pay on Delivery {!podAllowed && <span className="text-xs font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">Available in Lagos, Ogun, Oyo & Abuja only — choose Paystack/WhatsApp for {form.state}</span>}</span><span className="block text-xs text-slate-500 mt-0.5">Pay cash or transfer when your goods arrive. Our dispatch confirms by phone first.</span></button>
              <button onClick={() => setPaymentMethod('whatsapp')} className={`w-full border-2 rounded-2xl p-3.5 text-left ${paymentMethod === 'whatsapp' ? 'border-brand bg-blue-50' : 'border-slate-200'}`}><span className="flex items-center gap-2 font-bold text-navy"><MessageCircle size={17} className="text-[#25D366]" /> Order via WhatsApp</span><span className="block text-xs text-slate-500 mt-0.5">We create your order now, then send you a prefilled WhatsApp message to confirm items, delivery and payment.</span></button>
            </div>
            <label className="flex gap-2 text-sm text-slate-600 mt-4 cursor-pointer"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} className="mt-0.5 w-4 h-4 accent-[#1D6FFF]" /> I agree to Eskimi's <Link to="/terms" className="text-brand font-semibold underline">Terms</Link>, <Link to="/delivery-policy" className="text-brand font-semibold underline">Delivery Policy</Link> and <Link to="/warranty" className="text-brand font-semibold underline">Warranty & Returns</Link>. *</label>
            {fieldErr('consent')}
          </section>
        </div>
        <aside className="bg-white border border-slate-200 rounded-2xl p-5 sticky top-36">
          <h2 className="font-display font-extrabold text-navy">Order Summary</h2>
          <ul className="mt-3 space-y-2.5 max-h-64 overflow-y-auto pr-1">{cart.map((i: any) => <li key={i.id} className="flex gap-2 text-sm"><img src={i.image} alt="" className="w-11 h-11 rounded-lg object-cover" /><span className="flex-1 min-w-0"><span className="block font-semibold text-navy leading-tight line-clamp-2">{i.name}</span><span className="text-slate-400 text-xs">Qty {i.qty} × {formatNaira(i.price)}</span></span><span className="font-bold">{formatNaira(i.price * i.qty)}</span></li>)}</ul>
          <div className="flex gap-2 mt-4"><input value={couponCode} onChange={e => setCouponCode(e.target.value)} placeholder="Coupon code" className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-sm uppercase" /><span className="text-xs self-center text-slate-400">Try ESKIMI5K</span></div>
          <dl className="text-sm mt-4 space-y-2 border-t border-slate-100 pt-3">
            <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd className="font-semibold">{formatNaira(cartSubtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between text-emerald-600"><dt>Discount ({coupon?.code})</dt><dd>−{formatNaira(discount)}</dd></div>}
            {couponCode && discount === 0 && <p className="text-xs text-red-600">Coupon not valid for this basket (check minimum order).</p>}
            <div className="flex justify-between"><dt className="text-slate-500">Delivery ({deliveryMethod === 'pickup' ? 'Pickup' : form.state})</dt><dd className="font-semibold">{deliveryFee === 0 ? 'FREE' : formatNaira(deliveryFee)}</dd></div>
            <div className="flex justify-between text-base border-t border-slate-100 pt-2.5"><dt className="font-bold text-navy">Total</dt><dd className="font-display font-extrabold text-navy text-xl">{formatNaira(total)}</dd></div>
          </dl>
          <button disabled={busy} onClick={placeOrder} className="mt-4 w-full bg-ambercta hover:bg-yellow-400 text-navy font-extrabold py-3.5 rounded-xl disabled:opacity-50 flex items-center justify-center gap-2"><ShieldCheck size={18} /> {busy ? 'Placing order…' : paymentMethod === 'whatsapp' ? 'Place Order & WhatsApp Us' : `Place Order · ${formatNaira(total)}`}</button>
          <p className="text-[11px] text-slate-400 mt-2 text-center">Server recalculates all prices/fees. Stock is reserved when your order is placed.</p>
          <Link to="/cart" className="block text-center text-sm font-semibold text-brand mt-2">← Back to cart</Link>
        </aside>
      </div>
      {payModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/70" role="dialog" aria-modal="true">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 fade-up">
            <span className="bg-amber-100 text-amber-800 text-xs font-extrabold px-2.5 py-1 rounded-full">PAYSTACK DEMO MODE</span>
            <h3 className="font-display text-xl font-extrabold text-navy mt-3">Complete Payment — {formatNaira(payModal.order.total)}</h3>
            <p className="text-sm text-slate-600 mt-2">Order <strong>{payModal.order.order_number}</strong> created. No Paystack secret key is configured yet (owner: add <code className="bg-slate-100 px-1 rounded">PAYSTACK_SECRET_KEY</code> in server env to enable live card/USSD/transfer checkout).</p>
            <p className="text-sm text-slate-500 mt-2">Reference: <span className="font-mono text-xs">{payModal.init.reference}</span></p>
            <button onClick={confirmDemoPayment} className="mt-5 w-full bg-[#00C3F7] text-white font-extrabold py-3.5 rounded-xl flex items-center justify-center gap-2"><CheckCircle2 /> Simulate Successful Paystack Payment</button>
            <a href={waLink(`Hello Eskimi, I just placed order ${payModal.order.order_number} (${formatNaira(payModal.order.total)}) and want to pay by transfer/USSD. Please send payment details.`)} target="_blank" rel="noreferrer" className="mt-2 w-full border-2 border-slate-200 font-bold py-3 rounded-xl flex items-center justify-center gap-2"><MessageCircle size={17} className="text-[#25D366]" /> Pay via WhatsApp Instead</a>
            <button onClick={() => navigate(`/confirmation/${payModal.order.order_number}`, { state: { order: payModal.order } })} className="mt-3 w-full text-sm font-semibold text-slate-500">Continue without paying now (Pay on Delivery follow-up)</button>
          </div>
        </div>
      )}
    </main>
  );
}

export function Confirmation() {
  const loc = useLocation(); const order = (loc.state as any)?.order;
  const [fetched, setFetched] = useState<any>(null); const [err, setErr] = useState('');
  const orderNumber = (window.location.pathname.split('/').pop() || '');
  useEffect(() => { if (!order) apiGet(`/api/orders?orderNumber=${encodeURIComponent(orderNumber)}`).then(setFetched).catch((e: any) => setErr(e.message)); }, [order, orderNumber]);
  const o = order || fetched;
  const steps = ['Pending', 'Confirmed', 'Packed', 'Out for Delivery', 'Delivered'];
  return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      {err && !o ? <div className="text-center"><h1 className="font-display text-2xl font-extrabold text-navy">Order not found</h1><p className="text-slate-500 mt-2">{err}</p><Link to="/track" className="inline-block mt-5 bg-brand text-white font-bold px-5 py-3 rounded-xl">Track an Order</Link></div>
      : !o ? <div className="h-64 skeleton rounded-3xl" /> : (
        <div className="fade-up">
          <div className="text-center"><span className="inline-flex bg-emerald-100 text-emerald-700 rounded-full p-3"><CheckCircle2 size={36} /></span>
            <h1 className="font-display text-3xl font-extrabold text-navy mt-3">Order Confirmed!</h1>
            <p className="text-slate-500 mt-1">Thank you, {o.customer_name}. We have received your order and will confirm by phone/WhatsApp shortly.</p>
            <p className="mt-3 inline-block bg-navy text-white font-display font-extrabold px-5 py-2.5 rounded-xl">Order No: {o.order_number}</p></div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 mt-6">
            <div className="flex justify-between">{steps.map((s, i) => { const active = steps.indexOf(o.status) >= i; return <div key={s} className="flex-1 text-center"><span className={`mx-auto w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${active ? 'bg-brand text-white' : 'bg-slate-200 text-slate-500'}`}>{i + 1}</span><span className="block text-[10px] sm:text-xs mt-1 font-semibold text-slate-500 leading-tight">{s}</span></div>; })}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-5 mt-4">
            <h2 className="font-display font-bold text-navy">Items Ordered</h2>
            <ul className="mt-3 space-y-2 text-sm">{(o.items || []).map((i: any, idx: number) => <li key={idx} className="flex justify-between gap-2"><span>{i.name} <span className="text-slate-400">× {i.qty}</span></span><strong>{formatNaira(Number(i.price) * Number(i.qty))}</strong></li>)}</ul>
            <dl className="text-sm mt-4 border-t border-slate-100 pt-3 space-y-1.5">
              <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{formatNaira(o.subtotal)}</dd></div>
              {Number(o.discount) > 0 && <div className="flex justify-between text-emerald-600"><dt>Discount {o.coupon_code ? `(${o.coupon_code})` : ''}</dt><dd>−{formatNaira(o.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-slate-500">Delivery</dt><dd>{Number(o.delivery_fee) === 0 ? 'FREE' : formatNaira(o.delivery_fee)}</dd></div>
              <div className="flex justify-between font-extrabold text-navy text-base"><dt>Total {o.payment_status === 'paid' ? '(Paid)' : '(To Pay)'}</dt><dd>{formatNaira(o.total)}</dd></div>
            </dl>
            <p className="text-sm text-slate-500 mt-3">Payment: <strong>{o.payment_method === 'paystack' ? 'Paystack' : o.payment_method === 'pod' ? 'Pay on Delivery' : 'WhatsApp Order'}</strong> · Status: <strong className="text-brand">{o.payment_status}</strong><br />Delivery: {o.delivery_method === 'pickup' ? 'Pickup at Alaba shop' : `${o.address}, ${o.lga} ${o.state}`}<br />Phone: {o.phone}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 mt-5">
            <a href={waLink(`Hello Eskimi, I just placed order ${o.order_number} (${formatNaira(o.total)}). Please confirm.`)} target="_blank" rel="noreferrer" className="flex-1 bg-[#25D366] text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2"><MessageCircle size={18} /> Confirm on WhatsApp</a>
            <Link to={`/track?order=${o.order_number}&phone=${encodeURIComponent(o.phone || '')}`} className="flex-1 bg-navy text-white font-bold py-3.5 rounded-xl flex items-center justify-center">Track This Order</Link>
            <Link to="/shop" className="flex-1 border-2 border-slate-200 bg-white font-bold py-3.5 rounded-xl flex items-center justify-center">Continue Shopping</Link>
          </div>
          <p className="text-xs text-slate-400 text-center mt-4">Keep your order number safe. You can also track anytime with order number + phone.</p>
        </div>)}
    </main>
  );
}
