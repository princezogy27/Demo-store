import { useEffect, useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { apiDelete, apiGet, apiPost, apiPut } from '../../lib/api';
import { formatNaira } from '../../lib/format';
import { errorMessage, type DeliveryZone } from '../../lib/types';
import { Field, inp, type ToastFn } from './shared';

export default function DeliveryTab({ showToast }: { showToast: ToastFn }) {
  const [zones, setZones] = useState<DeliveryZone[]>([]); const [f, setF] = useState({ state: '', fee: '' });
  async function load() { try { setZones(await apiGet<DeliveryZone[]>('/api/content?resource=delivery')); } catch { /* ignore */ } }
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, []);
  async function add(e: FormEvent) { e.preventDefault(); try { await apiPost('/api/content?resource=delivery', { state: f.state, fee: Number(f.fee) }); showToast('Delivery zone saved'); setF({ state: '', fee: '' }); load(); } catch (er) { alert(errorMessage(er)); } }
  async function edit(z: DeliveryZone) { const fee = prompt(`Delivery fee for ${z.state} (₦)`, String(z.fee)); if (!fee) return; try { await apiPut('/api/content?resource=delivery', { id: z.id, fee: Number(fee) }); showToast('Fee updated'); load(); } catch (e) { alert(errorMessage(e)); } }
  async function del(z: DeliveryZone) { if (!confirm(`Remove ${z.state} zone? Default ₦7,000 will apply.`)) return; try { await apiDelete('/api/content?resource=delivery', { id: z.id }); load(); } catch (e) { alert(errorMessage(e)); } }
  return <div className="grid lg:grid-cols-[1fr_380px] gap-5 items-start">
    <section className="bg-white border border-slate-200 rounded-2xl p-5"><h3 className="font-display font-bold text-navy">Delivery Fees by State</h3><p className="text-xs text-slate-400 mt-1">States without a zone use the default ₦7,000 (shown in checkout). Pickup at Alaba is always free. Free delivery threshold is set in Settings (default ₦500,000).</p>
      <ul className="mt-4 divide-y divide-slate-100">{zones.map((z) => <li key={z.id} className="py-3 flex items-center gap-3 text-sm"><span className="flex-1 font-semibold text-navy">{z.state}</span><span className="font-bold">{formatNaira(z.fee)}</span><button onClick={() => edit(z)} className="text-brand font-bold text-xs bg-blue-50 px-2.5 py-1.5 rounded-lg">Edit Fee</button><button onClick={() => del(z)} className="text-red-500 p-1" aria-label="Delete zone"><Trash2 size={16} /></button></li>)}</ul></section>
    <form onSubmit={add} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"><h3 className="font-display font-bold text-navy">Add / Update Zone</h3><Field label="State"><input value={f.state} onChange={e => setF({ ...f, state: e.target.value })} required className={inp} placeholder="e.g. Enugu" /></Field><Field label="Fee ₦"><input type="number" value={f.fee} onChange={e => setF({ ...f, fee: e.target.value })} required className={inp} placeholder="7000" /></Field><p className="text-xs text-slate-400">To update an existing state, add it here with the new fee, or use Edit Fee in the list.</p><button className="bg-brand text-white font-bold px-4 py-2.5 rounded-xl text-sm w-full">Save Zone</button></form>
  </div>;
}
