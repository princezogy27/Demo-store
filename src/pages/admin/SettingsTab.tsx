import { useEffect, useState, type FormEvent } from 'react';
import { apiGet, apiPost } from '../../lib/api';
import { errorMessage } from '../../lib/types';
import { Field, inp, type ToastFn } from './shared';

export default function SettingsTab({ showToast }: { showToast: ToastFn }) {
  const [s, setS] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false);
  useEffect(() => { apiGet<Record<string, string>>('/api/content?resource=settings').then(d => setS(d || {})).catch(() => { /* settings are optional */ }); }, []);
  function set(k: string, v: string) { setS(prev => ({ ...prev, [k]: v })); }
  async function save(e: FormEvent, entries: [string, string][]) { e.preventDefault(); setBusy(true); try { for (const [k, v] of entries) await apiPost('/api/content?resource=settings', { key: k, value: v }); showToast('Settings saved'); } catch (er) { alert(errorMessage(er)); } finally { setBusy(false); } }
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
