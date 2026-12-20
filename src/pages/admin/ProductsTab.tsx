import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { apiDelete, apiPost, apiPut } from '../../lib/api';
import { formatNaira, slugify } from '../../lib/format';
import { errorMessage, type Brand, type Category, type Product } from '../../lib/types';
import { Field, emptyProduct, inp, uploadImage, type ProductForm, type ToastFn } from './shared';

export default function ProductsTab({ products, cats, brands, reload, showToast }: { products: Product[]; cats: Category[]; brands: Brand[]; reload: () => Promise<void>; showToast: ToastFn }) {
  const [form, setForm] = useState<ProductForm>(emptyProduct); const [editingId, setEditingId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [q, setQ] = useState('');
  const [adjust, setAdjust] = useState<Record<string, string>>({}); const [uploading, setUploading] = useState(false);
  const filtered = products.filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()) || (p.sku || '').toLowerCase().includes(q.toLowerCase()));
  function set<K extends keyof ProductForm>(k: K, v: ProductForm[K]) { setForm((f) => ({ ...f, [k]: v })); }
  function startEdit(p: Product) {
    const imgs = Array.isArray(p.images) ? p.images : (typeof p.images === 'string' && p.images ? [p.images] : []);
    setEditingId(p.id); setForm({ name: p.name, slug: p.slug, description: p.description || '', category_id: String(p.category_id || ''), brand_id: String(p.brand_id || ''), price: String(p.price), old_price: p.old_price ? String(p.old_price) : '', wholesale_price: p.wholesale_price ? String(p.wholesale_price) : '', sku: p.sku || '', stock: String(p.stock), images: imgs.join('\n'), specs: JSON.stringify(p.specs || {}, null, 1), warranty: p.warranty || '', featured: !!p.featured, is_hot: !!p.is_hot, is_new: !!p.is_new });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function reset() { setForm(emptyProduct); setEditingId(null); setErr(''); }
  async function onUpload(e: ChangeEvent<HTMLInputElement>) { const file = e.target.files?.[0]; if (!file) return; setUploading(true); try { const url = await uploadImage(file); set('images', form.images ? form.images + '\n' + url : url); showToast('Image uploaded to Supabase storage'); } catch (er) { setErr('Upload failed: ' + errorMessage(er, 'unknown error')); } finally { setUploading(false); } }
  function exportCsv() {
    const rows: (string | number)[][] = [['name','slug','sku','price','old_price','wholesale_price','stock','category_id','brand_id'], ...products.map((p) => [p.name, p.slug, p.sku || '', p.price, p.old_price || '', p.wholesale_price || '', p.stock, p.category_id || '', p.brand_id || ''])];
    const csv = rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'eskimi-products.csv'; a.click();
  }
  async function submit(e: FormEvent) {
    e.preventDefault(); setErr('');
    if (!form.name.trim()) { setErr('Product name is required'); return; }
    if (!form.price || Number(form.price) <= 0) { setErr('Enter a valid price in Naira'); return; }
    let specs: Record<string, unknown> = {}; try { specs = form.specs.trim() ? JSON.parse(form.specs) : {}; } catch { setErr('Specs must be valid JSON, e.g. {"Channels":"4"} — or leave blank.'); return; }
    setBusy(true);
    const payload = { name: form.name, slug: form.slug || slugify(form.name), description: form.description, category_id: form.category_id ? Number(form.category_id) : null, brand_id: form.brand_id ? Number(form.brand_id) : null, price: Number(form.price), old_price: form.old_price ? Number(form.old_price) : null, wholesale_price: form.wholesale_price ? Number(form.wholesale_price) : null, sku: form.sku || undefined, stock: Number(form.stock || 0), images: form.images.split('\n').map((line) => line.trim()).filter(Boolean), specs, warranty: form.warranty, featured: form.featured, is_hot: form.is_hot, is_new: form.is_new };
    try {
      if (editingId) await apiPut('/api/products', { id: editingId, ...payload }); else await apiPost('/api/products', payload);
      showToast(editingId ? 'Product updated' : 'Product added'); reset(); await reload();
    } catch (er) { setErr(errorMessage(er)); } finally { setBusy(false); }
  }
  async function del(p: Product) { if (!confirm(`Delete “${p.name}”? This cannot be undone.`)) return; try { await apiDelete('/api/products', { id: p.id }); showToast('Product deleted'); await reload(); } catch (e) { setErr(errorMessage(e)); } }
  async function adjustStock(p: Product) { const d = Number(adjust[p.id]); if (!d) { setErr('Enter a +/- quantity to adjust stock'); return; } try { await apiPut('/api/products', { id: p.id, stockDelta: d, reason: 'Manual adjustment in Admin' }); showToast('Stock adjusted'); await reload(); } catch (e) { setErr(errorMessage(e)); } }
  return <div className="grid xl:grid-cols-[420px_1fr] gap-5 items-start">
    <form onSubmit={submit} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 xl:sticky xl:top-36">
      <h3 className="font-display font-extrabold text-navy text-lg flex items-center gap-2">{editingId ? <Pencil size={18} /> : <Plus size={18} />} {editingId ? 'Edit Product' : 'Add Product'}</h3>
      {err && <p className="text-sm bg-red-50 border border-red-200 text-red-700 rounded-xl px-3 py-2.5 font-semibold">{err}</p>}
      <Field label="Product Name *"><input value={form.name} onChange={e => set('name', e.target.value)} className={inp} placeholder="e.g. Hikvision 4-Channel 2MP CCTV Kit" /></Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Category"><select value={form.category_id} onChange={e => set('category_id', e.target.value)} className={inp}><option value="">Select…</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Brand"><select value={form.brand_id} onChange={e => set('brand_id', e.target.value)} className={inp}><option value="">Select…</option>{brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Field label="Price ₦ *"><input type="number" value={form.price} onChange={e => set('price', e.target.value)} className={inp} placeholder="185000" /></Field>
        <Field label="Old Price ₦"><input type="number" value={form.old_price} onChange={e => set('old_price', e.target.value)} className={inp} placeholder="230000" /></Field>
        <Field label="Wholesale ₦"><input type="number" value={form.wholesale_price} onChange={e => set('wholesale_price', e.target.value)} className={inp} placeholder="Reseller" /></Field>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label="SKU"><input value={form.sku} onChange={e => set('sku', e.target.value)} className={inp} placeholder="Auto if blank" /></Field>
        <Field label="Stock"><input type="number" value={form.stock} onChange={e => set('stock', e.target.value)} className={inp} placeholder="20" /></Field>
      </div>
      <Field label="Description"><textarea value={form.description} onChange={e => set('description', e.target.value)} rows={3} className={inp} /></Field>
      <Field label="Image URLs (one per line)"><textarea value={form.images} onChange={e => set('images', e.target.value)} rows={3} className={inp} placeholder="https://…" /></Field>
      <div><label className="inline-flex items-center gap-2 text-sm font-semibold text-brand cursor-pointer"><Upload size={16} /> {uploading ? 'Uploading…' : 'Upload image to cloud storage'}<input type="file" accept="image/*" className="hidden" onChange={onUpload} /></label><span className="text-xs text-slate-400 block mt-0.5">or paste URLs above. Uploaded files go to Supabase bucket “eskimi-images”.</span></div>
      <Field label="Specs JSON"><textarea value={form.specs} onChange={e => set('specs', e.target.value)} rows={3} className={inp + ' font-mono text-xs'} placeholder={'{"Channels":"4","Resolution":"2MP"}'} /></Field>
      <Field label="Warranty Text"><input value={form.warranty} onChange={e => set('warranty', e.target.value)} className={inp} /></Field>
      <div className="flex gap-4 text-sm font-semibold text-slate-600 flex-wrap">
        <label className="flex gap-1.5 items-center cursor-pointer"><input type="checkbox" checked={form.featured} onChange={e => set('featured', e.target.checked)} className="accent-[#1D6FFF]" /> Featured</label>
        <label className="flex gap-1.5 items-center cursor-pointer"><input type="checkbox" checked={form.is_hot} onChange={e => set('is_hot', e.target.checked)} className="accent-[#1D6FFF]" /> Hot Deal</label>
        <label className="flex gap-1.5 items-center cursor-pointer"><input type="checkbox" checked={form.is_new} onChange={e => set('is_new', e.target.checked)} className="accent-[#1D6FFF]" /> New</label>
      </div>
      <div className="flex gap-2">
        <button disabled={busy} className="flex-1 bg-brand text-white font-extrabold py-3 rounded-xl disabled:opacity-50">{busy ? 'Saving…' : editingId ? 'Save Changes' : 'Add Product'}</button>
        {editingId && <button type="button" onClick={reset} className="border-2 border-slate-200 font-bold px-4 rounded-xl">Cancel</button>}
      </div>
    </form>
    <section className="bg-white border border-slate-200 rounded-2xl p-4">
      <div className="flex flex-wrap gap-2 items-center justify-between"><h3 className="font-display font-bold text-navy">Products ({products.length})</h3><div className="flex gap-2"><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name/SKU…" className="border border-slate-300 rounded-xl px-3 py-2 text-sm" /><button onClick={exportCsv} className="bg-navy text-white text-sm font-bold px-3.5 py-2 rounded-xl">Export CSV</button></div></div>
      <p className="text-xs text-slate-400 mt-1.5">CSV import: use Export CSV as template, edit in Excel, then ask owner/dev to bulk-import — or add products one-by-one here (live on store instantly).</p>
      <div className="divide-y divide-slate-100 mt-3 max-h-[720px] overflow-y-auto pr-1">{filtered.map((p) => (
        <div key={p.id} className="py-3 flex flex-wrap gap-3 items-center">
          <img src={(p.images && p.images[0]) || ''} alt="" className="w-12 h-12 rounded-lg object-cover bg-slate-100" />
          <div className="flex-1 min-w-[160px]"><p className="font-semibold text-navy text-sm leading-tight">{p.name} {p.is_hot && <span className="text-[10px] bg-red-600 text-white px-1.5 py-0.5 rounded-full font-bold">HOT</span>}{p.is_new && <span className="text-[10px] bg-emerald-600 text-white px-1.5 py-0.5 rounded-full font-bold ml-1">NEW</span>}</p><p className="text-xs text-slate-400">{p.sku} · {formatNaira(p.price)}{p.wholesale_price ? ` · WS ${formatNaira(p.wholesale_price)}` : ''} · <span className={Number(p.stock) <= 5 ? 'text-red-600 font-bold' : ''}>Stock {p.stock}</span></p></div>
          <div className="flex items-center gap-1.5"><input value={adjust[p.id] || ''} onChange={e => setAdjust({ ...adjust, [p.id]: e.target.value })} placeholder="±qty" className="w-16 border border-slate-200 rounded-lg px-2 py-1.5 text-xs" inputMode="numeric" /><button onClick={() => adjustStock(p)} className="text-xs font-bold bg-slate-100 px-2.5 py-1.5 rounded-lg">Adjust</button></div>
          <button onClick={() => startEdit(p)} className="p-2 text-brand" aria-label="Edit"><Pencil size={17} /></button>
          <button onClick={() => del(p)} className="p-2 text-red-500" aria-label="Delete"><Trash2 size={17} /></button>
        </div>))}{filtered.length === 0 && <p className="text-sm text-slate-500 py-6 text-center">No products match.</p>}</div>
    </section>
  </div>;
}
