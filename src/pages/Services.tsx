import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Cctv, Zap, Cable, CheckCircle2, Send } from 'lucide-react';
import { apiPost } from '../lib/api';
import { errorMessage } from '../lib/types';

export function ServiceForm({ preset = 'Installation booking', title }: { preset?: string; title?: string }) {
  const [f, setF] = useState({ name: '', business: '', phone: '', email: '', items: '', qty: '', message: '', type: preset });
  const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  function set(k: string, v: string) { setF(s => ({ ...s, [k]: v })); }
  async function submit(e: FormEvent) {
    e.preventDefault(); setMsg(''); setErr('');
    if (!f.name.trim()) { setErr('Please enter your name'); return; }
    if (f.phone.replace(/\D/g, '').length < 10) { setErr('Please enter a valid phone / WhatsApp number'); return; }
    setBusy(true);
    try { await apiPost('/api/quotes', { type: f.type, name: f.name, business: f.business, phone: f.phone, email: f.email, items_needed: f.items, quantity: f.qty, message: f.message }); setMsg('Request sent! Eskimi will call/WhatsApp you within working hours (Mon–Sat 8am–7pm) to confirm details and a site survey.'); setF({ name: '', business: '', phone: '', email: '', items: '', qty: '', message: '', type: preset }); }
    catch (er) { setErr(errorMessage(er, 'Could not send. Please WhatsApp us directly.')); }
    finally { setBusy(false); }
  }
  const inp = "mt-1 w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white";
  return (
    <form onSubmit={submit} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
      <h3 className="font-display font-extrabold text-navy text-lg">{title || 'Book / Request a Quote'}</h3>
      <select value={f.type} onChange={e => set('type', e.target.value)} className={inp} aria-label="Request type">
        <option>Installation booking</option><option>CCTV installation</option><option>Solar / Inverter installation</option><option>Wholesale quote request</option><option>General enquiry</option><option>Newsletter</option>
      </select>
      <div className="grid sm:grid-cols-2 gap-3">
        <div><label className="text-sm font-semibold text-slate-600">Name *<input value={f.name} onChange={e => set('name', e.target.value)} required className={inp} placeholder="Full name" /></label></div>
        <div><label className="text-sm font-semibold text-slate-600">Business / Company<input value={f.business} onChange={e => set('business', e.target.value)} className={inp} placeholder="Optional" /></label></div>
        <div><label className="text-sm font-semibold text-slate-600">Phone / WhatsApp *<input value={f.phone} onChange={e => set('phone', e.target.value)} required inputMode="tel" className={inp} placeholder="0801 234 5678" /></label></div>
        <div><label className="text-sm font-semibold text-slate-600">Email<input value={f.email} onChange={e => set('email', e.target.value)} type="email" className={inp} placeholder="you@business.ng" /></label></div>
      </div>
      <div className="grid sm:grid-cols-[1fr_140px] gap-3">
        <div><label className="text-sm font-semibold text-slate-600">Items / Service Needed<input value={f.items} onChange={e => set('items', e.target.value)} className={inp} placeholder="e.g. 8ch CCTV kit + installation, 3.5kVA inverter" /></label></div>
        <div><label className="text-sm font-semibold text-slate-600">Quantity<input value={f.qty} onChange={e => set('qty', e.target.value)} className={inp} placeholder="e.g. 5 sets" /></label></div>
      </div>
      <label className="block text-sm font-semibold text-slate-600">Details<textarea value={f.message} onChange={e => set('message', e.target.value)} rows={3} className={inp} placeholder="Location (state/LGA), site details, preferred date…" /></label>
      {err && <p className="text-sm bg-red-50 border border-red-200 text-red-700 rounded-xl px-3 py-2.5 font-semibold" role="alert">{err}</p>}
      {msg && <p className="text-sm bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl px-3 py-2.5 font-semibold flex gap-2" role="status"><CheckCircle2 className="shrink-0" size={18} />{msg}</p>}
      <button disabled={busy} className="bg-brand hover:bg-branddark text-white font-extrabold px-6 py-3 rounded-xl flex items-center gap-2 disabled:opacity-50"><Send size={17} />{busy ? 'Sending…' : 'Submit Request'}</button>
    </form>
  );
}

export default function Services() {
  return (
    <main className="max-w-7xl mx-auto px-4 py-6">
      <h1 className="font-display text-3xl font-extrabold text-navy">Installation & Services</h1>
      <p className="text-slate-600 mt-2 max-w-3xl">We install what we sell — correctly, neatly and with warranty. Serving Lagos & Ogun daily; other states by arrangement. Book a site survey and get a fixed quote before work starts.</p>
      <div className="grid md:grid-cols-3 gap-4 mt-7">
        {[
          { icon: Cctv, title: 'CCTV Installation', price: 'Site survey from ₦15,000 (credited on install)', points: ['Camera mounting, cabling & trunking', 'DVR/NVR setup, hard drive & remote viewing (phone app)', 'Power supply, surge protection & labelling', 'User training + warranty on workmanship'], cta: '/shop?category=1', ctaLabel: 'Shop CCTV Kits' },
          { icon: Zap, title: 'Solar / Inverter Installation', price: 'Load audit & installation from ₦35,000', points: ['Home/office load audit & correct sizing', 'Battery, inverter, panels & changeover wiring', 'Solar mounting, earthing & protection', 'Handover training & battery care guide'], cta: '/shop?category=2', ctaLabel: 'Shop Power Solutions' },
          { icon: Cable, title: 'Cabling & Networking', price: 'From ₦8,000 per point', points: ['Cat6 structured cabling for offices & estates', 'Wi-Fi access points & router configuration', 'HDMI/coax runs for TVs & projectors', 'Testing, labelling & documentation'], cta: '/shop?category=3', ctaLabel: 'Shop Cables' },
        ].map((s, i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-3xl p-6 flex flex-col hover:shadow-lg transition">
            <span className="bg-blue-50 text-brand rounded-2xl p-3 w-fit"><s.icon size={26} /></span>
            <h2 className="font-display font-extrabold text-navy text-xl mt-3">{s.title}</h2>
            <p className="text-sm font-bold text-emerald-700 mt-1">{s.price}</p>
            <ul className="space-y-2 mt-3 text-sm text-slate-600 flex-1">{s.points.map((pt: string, j: number) => <li key={j} className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />{pt}</li>)}</ul>
            <Link to={s.cta} className="mt-5 text-center bg-navy text-white font-bold py-3 rounded-xl">{s.ctaLabel}</Link>
          </div>
        ))}
      </div>
      <div className="grid lg:grid-cols-[1fr_460px] gap-6 mt-8 items-start">
        <div className="bg-navy rounded-3xl p-6 sm:p-8 text-white">
          <h2 className="font-display text-2xl font-extrabold">How installation works</h2>
          <ol className="mt-4 space-y-4 text-sm">
            {[['1. Tell us what you need', 'Fill the booking form or WhatsApp us with photos of your space / appliance list.'], ['2. Site survey & fixed quote', 'We visit (Lagos/Ogun), audit load or camera positions, and give a written fixed price — no surprises.'], ['3. Installation day', 'Neat wiring, labelled connections, testing and cleanup. Most home installs finish same day.'], ['4. Handover & warranty', 'We configure your app/remote viewing, train you, and issue warranty cards for products + workmanship.']].map(([t, d], i) => <li key={i} className="flex gap-3"><span className="bg-ambercta text-navy font-extrabold w-8 h-8 rounded-full flex items-center justify-center shrink-0">{i + 1}</span><span><strong className="block">{t}</strong><span className="text-blue-200">{d}</span></span></li>)}
          </ol>
          <p className="text-xs text-blue-300 mt-5">For installers buying kits for client jobs, ask about trade accounts on the Wholesale page.</p>
        </div>
        <ServiceForm preset="Installation booking" title="Book Installation / Site Survey" />
      </div>
    </main>
  );
}
