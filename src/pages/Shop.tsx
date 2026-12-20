import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { SlidersHorizontal, LayoutGrid, List, X, ChevronLeft, ChevronRight, SearchX } from 'lucide-react';
import { apiGet } from '../lib/api';
import ProductCard, { SkeletonCard } from '../components/ProductCard';
import { formatNaira } from '../lib/format';
import type { Brand, Category, Product, ProductListResponse } from '../lib/types';

const PRICE_PRESETS = [10000, 50000, 100000, 200000, 500000];

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [total, setTotal] = useState(0); const [pages, setPages] = useState(1);
  const [cats, setCats] = useState<Category[]>([]); const [brands, setBrands] = useState<Brand[]>([]);
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const page = Number(params.get('page') || 1);
  const category = params.get('category') || '';
  const brand = params.get('brand') || '';
  const search = params.get('search') || '';
  const flag = params.get('flag') || '';
  const sort = params.get('sort') || 'newest';
  const inStock = params.get('inStock') === '1';
  const minPrice = params.get('minPrice') || ''; const maxPrice = params.get('maxPrice') || '';
  const minRating = params.get('minRating') || '';

  function update(patch: Record<string, string>) {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => { if (!v) next.delete(k); else next.set(k, v); });
    if (!('page' in patch)) next.delete('page');
    setParams(next);
  }
  useEffect(() => {
    apiGet<Category[]>('/api/content?resource=categories').then(d => Array.isArray(d) && setCats(d)).catch(() => { /* categories are optional */ });
    apiGet<Brand[]>('/api/content?resource=brands').then(d => Array.isArray(d) && setBrands(d)).catch(() => { /* brands are optional */ });
  }, []);
  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true); setError('');
    const qs = new URLSearchParams({ page: String(page), limit: '12', sort });
    if (category) qs.set('category', category); if (brand) qs.set('brand', brand); if (search) qs.set('search', search);
    if (flag) qs.set('flag', flag); if (inStock) qs.set('inStock', '1'); if (minPrice) qs.set('minPrice', minPrice);
    if (maxPrice) qs.set('maxPrice', maxPrice); if (minRating) qs.set('minRating', minRating);
    apiGet<ProductListResponse>(`/api/products?${qs.toString()}`).then(d => { if (!cancelled) { setItems(d.items || []); setTotal(d.total || 0); setPages(d.pages || 1); } })
      .catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : 'Could not load products.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [category, brand, search, flag, sort, inStock, minPrice, maxPrice, minRating, page]);

  const activeCat = useMemo(() => cats.find((c) => String(c.id) === category), [cats, category]);
  const title = search ? `Results for “${search}”` : flag === 'hot' ? 'Hot Deals' : flag === 'new' ? 'New Arrivals' : activeCat ? activeCat.name : 'Shop All Electronics';
  const activeFilters = [search, flag, brand, inStock ? 'inStock' : '', minPrice, maxPrice, minRating].filter(Boolean).length;

  const filterPanel = (
    <div className="space-y-6">
      <div>
        <h4 className="font-display font-bold text-navy mb-2">Category</h4>
        <button onClick={() => update({ category: '' })} className={`block w-full text-left text-sm py-1.5 px-2 rounded-lg ${!category ? 'bg-blue-50 text-brand font-bold' : 'text-slate-600 hover:bg-slate-50'}`}>All Categories</button>
        {cats.map((c) => <button key={c.id} onClick={() => update({ category: String(c.id) })} className={`block w-full text-left text-sm py-1.5 px-2 rounded-lg ${String(category) === String(c.id) ? 'bg-blue-50 text-brand font-bold' : 'text-slate-600 hover:bg-slate-50'}`}>{c.name}</button>)}
      </div>
      <div>
        <h4 className="font-display font-bold text-navy mb-2">Brand</h4>
        <button onClick={() => update({ brand: '' })} className={`block w-full text-left text-sm py-1.5 px-2 rounded-lg ${!brand ? 'bg-blue-50 text-brand font-bold' : 'text-slate-600'}`}>All Brands</button>
        {brands.map((b) => <button key={b.id} onClick={() => update({ brand: String(b.id) })} className={`block w-full text-left text-sm py-1.5 px-2 rounded-lg ${String(brand) === String(b.id) ? 'bg-blue-50 text-brand font-bold' : 'text-slate-600 hover:bg-slate-50'}`}>{b.name}</button>)}
      </div>
      <div>
        <h4 className="font-display font-bold text-navy mb-2">Price Range</h4>
        <div className="flex gap-2">
          <input type="number" placeholder="Min ₦" value={minPrice} onChange={e => update({ minPrice: e.target.value })} className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-sm" />
          <input type="number" placeholder="Max ₦" value={maxPrice} onChange={e => update({ maxPrice: e.target.value })} className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-sm" />
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2">{PRICE_PRESETS.map(p => <button key={p} onClick={() => update({ minPrice: '', maxPrice: String(p) })} className="text-xs border border-slate-200 rounded-full px-2.5 py-1 hover:border-brand hover:text-brand">Under {formatNaira(p)}</button>)}</div>
      </div>
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer"><input type="checkbox" checked={inStock} onChange={e => update({ inStock: e.target.checked ? '1' : '' })} className="w-4 h-4 accent-[#1D6FFF]" /> In stock only</label>
        <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer"><input type="radio" name="rating" checked={minRating === '4'} onChange={() => update({ minRating: '4' })} className="w-4 h-4 accent-[#1D6FFF]" /> 4★ & above</label>
        <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer"><input type="radio" name="rating" checked={!minRating} onChange={() => update({ minRating: '' })} className="w-4 h-4 accent-[#1D6FFF]" /> Any rating</label>
        <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer"><input type="checkbox" checked={flag === 'hot'} onChange={e => update({ flag: e.target.checked ? 'hot' : '' })} className="w-4 h-4 accent-[#1D6FFF]" /> Hot deals only</label>
      </div>
      {activeFilters > 0 && <button onClick={() => setParams(new URLSearchParams())} className="text-sm font-bold text-red-600 flex items-center gap-1"><X size={15} /> Clear all filters</button>}
    </div>
  );
  return (
    <main className="max-w-7xl mx-auto px-4 py-6">
      <nav className="text-xs text-slate-400 mb-2" aria-label="Breadcrumb"><Link to="/" className="hover:text-brand">Home</Link> / <span className="text-slate-600 font-medium">{title}</span></nav>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-display text-2xl sm:text-3xl font-extrabold text-navy">{title}</h1><p className="text-sm text-slate-500 mt-1">{loading ? 'Loading genuine stock…' : `${total} product${total === 1 ? '' : 's'} · Original with warranty · Delivery nationwide`}</p></div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-500 hidden sm:inline" htmlFor="sort">Sort:</label>
          <select id="sort" value={sort} onChange={e => update({ sort: e.target.value })} className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white">
            <option value="newest">Newest</option><option value="popular">Most Popular</option><option value="price_asc">Price: Low to High</option><option value="price_desc">Price: High to Low</option>
          </select>
          <div className="flex border border-slate-300 rounded-xl overflow-hidden bg-white">
            <button onClick={() => setLayout('grid')} aria-label="Grid view" className={`p-2 ${layout === 'grid' ? 'bg-navy text-white' : 'text-slate-500'}`}><LayoutGrid size={17} /></button>
            <button onClick={() => setLayout('list')} aria-label="List view" className={`p-2 ${layout === 'list' ? 'bg-navy text-white' : 'text-slate-500'}`}><List size={17} /></button>
          </div>
          <button onClick={() => setFiltersOpen(true)} className="lg:hidden bg-navy text-white px-3 py-2 rounded-xl text-sm font-bold flex items-center gap-1.5"><SlidersHorizontal size={15} /> Filters{activeFilters ? ` (${activeFilters})` : ''}</button>
        </div>
      </div>
      <div className="grid lg:grid-cols-[240px_1fr] gap-6 mt-6 items-start">
        <aside className="hidden lg:block bg-white border border-slate-200 rounded-2xl p-4 sticky top-36">{filterPanel}</aside>
        <div>
          {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 mb-4 text-sm font-medium">{error} <button onClick={() => window.location.reload()} className="underline font-bold ml-1">Retry</button></div>}
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">{Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}</div>
          ) : items.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-10 text-center">
              <SearchX className="mx-auto text-slate-300" size={44} />
              <h2 className="font-display font-bold text-navy text-xl mt-3">No products match your filters</h2>
              <p className="text-sm text-slate-500 mt-1">Try a different search (e.g. “inverter”, “HDMI”, “CCTV”) or clear the filters.</p>
              <button onClick={() => setParams(new URLSearchParams())} className="mt-4 bg-brand text-white font-bold px-5 py-2.5 rounded-xl">Clear Filters & Search</button>
            </div>
          ) : layout === 'grid' ? (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">{items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
          ) : (
            <div className="space-y-3">{items.map((p) => <ProductCard key={p.id} product={p} layout="list" />)}</div>
          )}
          {pages > 1 && !loading && (
            <nav className="flex items-center justify-center gap-2 mt-8" aria-label="Pagination">
              <button disabled={page <= 1} onClick={() => update({ page: String(page - 1) })} className="p-2.5 bg-white border border-slate-200 rounded-xl disabled:opacity-40" aria-label="Previous page"><ChevronLeft size={17} /></button>
              {Array.from({ length: pages }).map((_, i) => <button key={i} onClick={() => update({ page: String(i + 1) })} className={`min-w-10 px-2 py-2.5 rounded-xl font-bold text-sm ${page === i + 1 ? 'bg-navy text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>{i + 1}</button>)}
              <button disabled={page >= pages} onClick={() => update({ page: String(page + 1) })} className="p-2.5 bg-white border border-slate-200 rounded-xl disabled:opacity-40" aria-label="Next page"><ChevronRight size={17} /></button>
            </nav>
          )}
        </div>
      </div>
      {filtersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-navy/60" onClick={() => setFiltersOpen(false)} />
          <div className="absolute right-0 top-0 bottom-0 w-[85%] max-w-sm bg-white p-5 overflow-y-auto fade-up">
            <div className="flex items-center justify-between mb-4"><h3 className="font-display font-extrabold text-navy text-lg">Filters</h3><button onClick={() => setFiltersOpen(false)} aria-label="Close filters"><X /></button></div>
            {filterPanel}
            <button onClick={() => setFiltersOpen(false)} className="mt-6 w-full bg-brand text-white font-bold py-3 rounded-xl">Show {total} Products</button>
          </div>
        </div>
      )}
    </main>
  );
}
