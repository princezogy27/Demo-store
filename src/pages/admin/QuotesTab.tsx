import { useEffect, useState } from 'react';
import { apiGet, apiPut } from '../../lib/api';
import { waLink } from '../../lib/format';
import { errorMessage, type QuoteRequest } from '../../lib/types';
import type { ToastFn } from './shared';

export default function QuotesTab({ showToast }: { showToast: ToastFn }) {
  const [quotes, setQuotes] = useState<QuoteRequest[]>([]); const [filter, setFilter] = useState('');
  async function load() { try { setQuotes(await apiGet<QuoteRequest[]>('/api/quotes')); } catch { /* ignore */ } }
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, []);
  const shown = filter ? quotes.filter((q) => q.type === filter) : quotes;
  async function setStatus(q: QuoteRequest, status: string) { try { await apiPut('/api/quotes', { id: q.id, status }); showToast('Request updated'); load(); } catch (e) { alert(errorMessage(e)); } }
  const types: string[] = [...new Set(quotes.map((q) => q.type))];
  return <div><div className="flex flex-wrap gap-2 mb-4"><button onClick={() => setFilter('')} className={`px-3.5 py-2 rounded-xl text-sm font-bold ${!filter ? 'bg-navy text-white' : 'bg-white border border-slate-200'}`}>All ({quotes.length})</button>{types.map((t) => <button key={t} onClick={() => setFilter(t)} className={`px-3.5 py-2 rounded-xl text-sm font-bold ${filter === t ? 'bg-brand text-white' : 'bg-white border border-slate-200'}`}>{t}</button>)}</div>
    <div className="space-y-3">{shown.length === 0 ? <p className="bg-white border border-slate-200 rounded-2xl p-6 text-sm text-slate-500 text-center">No requests yet. Wholesale quotes, installation bookings and newsletter signups will appear here.</p> : shown.map((q) => <div key={q.id} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-3"><div className="flex-1 min-w-0"><p className="font-bold text-navy">{q.name} {q.business && <span className="text-slate-400 font-normal">· {q.business}</span>} <span className="text-[11px] bg-blue-50 text-brand font-bold px-2 py-0.5 rounded-full">{q.type}</span> <span className="text-[11px] bg-slate-100 font-bold px-2 py-0.5 rounded-full">{q.status}</span></p><p className="text-sm text-slate-600 mt-1">{q.items_needed} {q.quantity && `· Qty: ${q.quantity}`}</p>{q.message && <p className="text-sm text-slate-500 mt-0.5">{q.message}</p>}<p className="text-xs text-slate-400 mt-1">{q.phone} {q.email && `· ${q.email}`} · {new Date(q.created_at).toLocaleString('en-NG')}</p></div>
      <div className="flex flex-wrap gap-1.5 shrink-0 items-start"><a href={waLink(`Hello ${q.name}, regarding your ${q.type} request to Eskimi Electronics (${q.items_needed || 'enquiry'}):`)} target="_blank" rel="noreferrer" className="bg-[#25D366] text-white text-xs font-bold px-3 py-2.5 rounded-lg">WhatsApp</a><select value={q.status} onChange={e => setStatus(q, e.target.value)} className="border border-slate-300 rounded-lg px-2 py-2 text-xs font-bold bg-white" aria-label="Status"><option>New</option><option>Contacted</option><option>Quoted</option><option>Done</option></select></div></div>)}</div></div>;
}
