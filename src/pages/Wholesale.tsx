import { Link } from 'react-router-dom';
import { BadgePercent, Truck, ShieldCheck, Users, FileCheck } from 'lucide-react';
import { ServiceForm } from './Services';
import { formatNaira } from '../lib/format';

export default function Wholesale() {
  const tiers: { name: string; range: string; perks: string[]; hot?: boolean }[] = [
    { name: 'Retail', range: '1 – 4 units', perks: ['Standard shop prices', 'Warranty included', 'Pay on delivery (selected areas)'] },
    { name: 'Reseller', range: '5+ units / ₦250,000+', perks: ['Wholesale tier price shown in shop', 'Priority stock reservation', 'Dedicated WhatsApp line', 'Weekly price list'], hot: true },
    { name: 'Installer / Bulk', range: 'Project quantities', perks: ['Project-based quotes in 24hrs', 'Delivery to site nationwide', 'Credit terms by agreement*'] },
  ];
  return (
    <main className="max-w-7xl mx-auto px-4 py-6">
      <span className="bg-ambercta text-navy text-[11px] font-extrabold px-2.5 py-1 rounded-full">WHOLESALE & RESELLER</span>
      <h1 className="font-display text-3xl font-extrabold text-navy mt-2">Reseller & Wholesale Pricing</h1>
      <p className="text-slate-600 mt-2 max-w-3xl">Installers, shops and resellers across Nigeria buy from Eskimi at Alaba wholesale prices. Approved reseller accounts automatically see wholesale prices on every product — no need to ask for each item.</p>
      <div className="grid md:grid-cols-3 gap-4 mt-7">
        {tiers.map((t, i) => (
          <div key={i} className={`rounded-3xl p-6 border ${t.hot ? 'bg-navy text-white border-navy shadow-xl' : 'bg-white border-slate-200'}`}>
            <h2 className="font-display font-extrabold text-xl">{t.name}</h2><p className={`text-sm font-bold mt-0.5 ${t.hot ? 'text-ambercta' : 'text-brand'}`}>{t.range}</p>
            <ul className="space-y-2 mt-4 text-sm">{t.perks.map((p: string, j: number) => <li key={j} className="flex gap-2"><ShieldCheck size={16} className={t.hot ? 'text-ambercta shrink-0 mt-0.5' : 'text-emerald-500 shrink-0 mt-0.5'} />{p}</li>)}</ul>
            {t.hot && <Link to="/account" className="block text-center mt-5 bg-ambercta text-navy font-extrabold py-3 rounded-xl">Request Reseller Approval</Link>}
          </div>
        ))}
      </div>
      <p className="text-xs text-slate-400 mt-2">*Credit terms subject to verification and trading history. Deposit is normally required for first orders.</p>
      <div className="grid lg:grid-cols-[1fr_480px] gap-6 mt-8 items-start">
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex gap-4"><span className="bg-blue-50 text-brand rounded-2xl p-3 h-fit"><BadgePercent size={24} /></span><div><h3 className="font-display font-bold text-navy">Example reseller savings</h3><p className="text-sm text-slate-600 mt-1">Hikvision 4-Channel CCTV Kit: retail {formatNaira(185000)} → reseller {formatNaira(158000)}. Cat6 305m box: retail {formatNaira(68000)} → reseller {formatNaira(59000)}. Oraimo 20,000mAh power bank: retail {formatNaira(18500)} → reseller {formatNaira(15500)}. Exact tier prices appear in the shop once approved (owner confirms live prices in Admin).</p></div></div>
          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex gap-4"><span className="bg-blue-50 text-brand rounded-2xl p-3 h-fit"><Users size={24} /></span><div><h3 className="font-display font-bold text-navy">Who qualifies?</h3><p className="text-sm text-slate-600 mt-1">Registered businesses, phone/electronics shops, CCTV & solar installers, estates/facility managers and online resellers. We verify business name, phone and trading location — approval is usually same working day.</p></div></div>
          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex gap-4"><span className="bg-blue-50 text-brand rounded-2xl p-3 h-fit"><FileCheck size={24} /></span><div><h3 className="font-display font-bold text-navy">How approval works</h3><ol className="list-decimal ml-5 text-sm text-slate-600 mt-1 space-y-1"><li>Create a free account and request reseller approval (My Account → Profile).</li><li>Or submit the quote form — we call to verify.</li><li>Owner approves in Admin → Customers. Wholesale prices unlock instantly.</li></ol></div></div>
          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex gap-4"><span className="bg-blue-50 text-brand rounded-2xl p-3 h-fit"><Truck size={24} /></span><div><h3 className="font-display font-bold text-navy">Bulk delivery</h3><p className="text-sm text-slate-600 mt-1">Waybill/dispatch to all 36 states + FCT. Lagos & Ogun same/next-day. Bulk orders well-packed with invoice and warranty cards per unit.</p></div></div>
        </div>
        <ServiceForm preset="Wholesale quote request" title="Request a Wholesale Quote" />
      </div>
    </main>
  );
}
