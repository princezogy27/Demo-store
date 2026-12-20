import { useEffect, useState, type FormEvent } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Star, Heart, GitCompareArrows, ShoppingCart, Zap, MessageCircle, ShieldCheck, Truck, BadgeCheck, Minus, Plus, ChevronLeft, Check } from 'lucide-react';
import { apiGet, apiPost } from '../lib/api';
import ProductCard from '../components/ProductCard';
import { formatNaira, waLink, productImage, NIGERIAN_STATES } from '../lib/format';
import { useStore } from '../contexts/StoreContext';
import { useAuth } from '../contexts/AuthContext';
import { errorMessage, type DeliveryZone, type Product, type ProductListResponse, type Review } from '../lib/types';

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, wishlist, toggleCompare, compare, pushRecent, showToast } = useStore();
  const { user, isReseller } = useAuth();
  const [p, setP] = useState<Product | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [imgIdx, setImgIdx] = useState(0); const [qty, setQty] = useState(1);
  const [related, setRelated] = useState<Product[]>([]); const [reviews, setReviews] = useState<Review[]>([]);
  const [state, setState] = useState('Lagos'); const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [revName, setRevName] = useState(''); const [revRating, setRevRating] = useState(5); const [revComment, setRevComment] = useState(''); const [revMsg, setRevMsg] = useState(''); const [revBusy, setRevBusy] = useState(false);
  const [zoom, setZoom] = useState(false); const [origin, setOrigin] = useState('50% 50%');
  useEffect(() => {
    if (!slug) return;
    let cancel = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true); setError(''); setP(null);
    apiGet<Product>(`/api/products?slug=${encodeURIComponent(slug)}`).then(async (prod) => {
      if (cancel) return; setP(prod); pushRecent(prod.id);
      const [rel, rev, z] = await Promise.all([
        apiGet<ProductListResponse>(`/api/products?category=${prod.category_id}&limit=8`).catch(() => ({ items: [] as Product[] })),
        apiGet<Review[]>(`/api/reviews?productId=${prod.id}`).catch(() => [] as Review[]),
        apiGet<DeliveryZone[]>('/api/content?resource=delivery').catch(() => [] as DeliveryZone[]),
      ]);
      if (!cancel) { setRelated((rel.items || []).filter(x => x.id !== prod.id).slice(0, 4)); setReviews(Array.isArray(rev) ? rev : []); setZones(Array.isArray(z) ? z : []); }
    }).catch((e) => { if (!cancel) setError(errorMessage(e, 'Product not found.')); }).finally(() => { if (!cancel) setLoading(false); });
    return () => { cancel = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (user) setRevName((user.user_metadata as { name?: string } | undefined)?.name || user.email?.split('@')[0] || ''); }, [user]);
  if (loading) return <main className="max-w-7xl mx-auto px-4 py-8 grid md:grid-cols-2 gap-8"><div className="h-96 skeleton rounded-3xl" /><div className="space-y-3"><div className="h-6 skeleton rounded w-3/4" /><div className="h-4 skeleton rounded w-1/2" /><div className="h-10 skeleton rounded w-1/3" /><div className="h-11 skeleton rounded" /></div></main>;
  if (error || !p) return <main className="max-w-3xl mx-auto px-4 py-16 text-center"><h1 className="font-display text-2xl font-extrabold text-navy">Product not found</h1><p className="text-slate-500 mt-2">{error || 'This product may have been removed.'}</p><Link to="/shop" className="inline-block mt-5 bg-brand text-white font-bold px-6 py-3 rounded-xl">Continue Shopping</Link></main>;
  const images: string[] = (Array.isArray(p.images) && p.images.length ? p.images : [productImage(p)]);
  const displayPrice = isReseller && p.wholesale_price ? Number(p.wholesale_price) : Number(p.price);
  const oldPrice = p.old_price ? Number(p.old_price) : null;
  const discount = oldPrice && oldPrice > Number(p.price) ? Math.round((1 - Number(p.price) / oldPrice) * 100) : 0;
  const inStock = Number(p.stock) > 0;
  const zone = zones.find((z) => z.state?.toLowerCase() === state.toLowerCase());
  const fee = zone ? Number(zone.fee) : 7000;
  const specs: Record<string, string | number> = p.specs && typeof p.specs === 'object' ? p.specs : {};
  const specEntries = Object.entries(specs).filter(([k, v]) => k && v !== '' && v !== null);
  const whatsappMsg = `Hello Eskimi Electronics, I want to order:\n\n${p.name}\nPrice: ${formatNaira(displayPrice)}\nQuantity: ${qty}\nProduct: ${window.location.origin}/product/${p.slug}`;
  async function submitReview(e: FormEvent) {
    e.preventDefault(); setRevMsg('');
    if (!p) return;
    if (!revComment.trim()) { setRevMsg('Please write a short review.'); return; }
    setRevBusy(true);
    try { const r = await apiPost<{ verified?: boolean }>('/api/reviews', { product_id: p.id, user_name: revName || 'Customer', email: user?.email || '', rating: revRating, comment: revComment }); setRevMsg(r.verified ? 'Thanks! Your verified review was submitted for moderation approval.' : 'Thanks! Your review was submitted and will appear after moderation. Verified buyers (matching order email) get a badge.'); setRevComment(''); showToast('Review submitted'); }
    catch (err) { setRevMsg(errorMessage(err, 'Could not submit review.')); }
    finally { setRevBusy(false); }
  }
  return (
    <main className="max-w-7xl mx-auto px-4 py-5">
      <Link to="/shop" className="inline-flex items-center gap-1 text-sm font-semibold text-brand mb-4"><ChevronLeft size={16} /> Back to shop</Link>
      <div className="grid lg:grid-cols-2 gap-8">
        <div>
          <div className="relative bg-white border border-slate-200 rounded-3xl overflow-hidden cursor-zoom-in" onMouseEnter={() => setZoom(true)} onMouseLeave={() => setZoom(false)} onMouseMove={e => { const r = e.currentTarget.getBoundingClientRect(); setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); }}>
            <img src={images[imgIdx]} alt={p.name} className="w-full h-[340px] sm:h-[440px] object-cover transition-transform duration-200" style={{ transform: zoom ? 'scale(1.9)' : 'scale(1)', transformOrigin: origin }} />
            <div className="absolute top-3 left-3 flex gap-1.5 flex-wrap">
              {discount > 0 && <span className="bg-ambercta text-navy text-xs font-extrabold px-2.5 py-1 rounded-full">-{discount}% OFF</span>}
              {p.is_hot && <span className="bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">HOT DEAL</span>}
              {p.is_new && <span className="bg-emerald-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">NEW ARRIVAL</span>}
              <span className="bg-navy text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1"><BadgeCheck size={12} /> ORIGINAL</span>
            </div>
          </div>
          {images.length > 1 && <div className="flex gap-2 mt-3">{images.map((src: string, i: number) => <button key={i} onClick={() => setImgIdx(i)} className={`rounded-xl overflow-hidden border-2 ${i === imgIdx ? 'border-brand' : 'border-transparent'}`} aria-label={`Image ${i + 1}`}><img src={src} alt="" loading="lazy" className="w-20 h-20 object-cover" /></button>)}</div>}
          <p className="text-xs text-slate-400 mt-2">Hover / tap to zoom · Images are placeholders owned by the store can replace in Admin → Products.</p>
        </div>
        <div>
          <p className="text-sm font-bold text-brand">{p.brands?.name || ''} {p.categories?.name && <span className="text-slate-400 font-medium">· {p.categories.name}</span>}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-navy leading-tight mt-1">{p.name}</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className="flex gap-0.5">{[1,2,3,4,5].map(i => <Star key={i} size={16} className={i <= Math.round(Number(p.rating || 0)) ? 'text-ambercta fill-ambercta' : 'text-slate-300'} />)}</span>
            <span className="text-sm text-slate-500">{Number(p.rating || 0).toFixed(1)} · {p.review_count || 0} reviews</span>
            <span className="text-xs text-slate-400">SKU: <span className="font-mono font-semibold text-slate-600">{p.sku}</span></span>
          </div>
          <div className="flex items-baseline gap-3 mt-4 flex-wrap">
            <span className="font-display text-3xl sm:text-4xl font-extrabold text-navy">{formatNaira(displayPrice)}</span>
            {oldPrice && oldPrice > displayPrice && <><span className="text-lg text-slate-400 line-through">{formatNaira(oldPrice)}</span><span className="bg-red-50 text-red-600 font-bold text-sm px-2 py-1 rounded-lg">Save {formatNaira(oldPrice - Number(p.price))}</span></>}
          </div>
          {isReseller && p.wholesale_price && <p className="text-sm font-bold text-emerald-700 mt-1">Reseller price shown · Retail price {formatNaira(p.price)} · Min. order may apply — confirm on WhatsApp.</p>}
          <p className={`mt-2 font-semibold text-sm flex items-center gap-1.5 ${inStock ? 'text-emerald-600' : 'text-red-600'}`}>{inStock ? <><Check size={16} /> In stock {Number(p.stock) <= 5 ? `— only ${p.stock} left, order soon` : `(${p.stock} available)`}</> : 'Out of stock — join WhatsApp waitlist below'}</p>
          {p.description && <p className="text-slate-600 mt-4 leading-relaxed">{p.description}</p>}
          <div className="flex items-center gap-3 mt-5">
            <span className="text-sm font-semibold text-slate-600">Qty:</span>
            <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden bg-white">
              <button onClick={() => setQty(Math.max(1, qty - 1))} className="px-3 py-2.5 hover:bg-slate-50" aria-label="Decrease quantity"><Minus size={16} /></button>
              <span className="min-w-10 text-center font-bold">{qty}</span>
              <button onClick={() => setQty(qty + 1)} className="px-3 py-2.5 hover:bg-slate-50" aria-label="Increase quantity"><Plus size={16} /></button>
            </div>
            <button onClick={() => toggleWishlist(p.id)} className={`flex items-center gap-1.5 text-sm font-semibold px-3 py-2.5 rounded-xl border ${wishlist.includes(p.id) ? 'bg-red-50 border-red-200 text-red-600' : 'border-slate-200 bg-white text-slate-600'}`}><Heart size={16} className={wishlist.includes(p.id) ? 'fill-red-500 text-red-500' : ''} /> Wishlist</button>
            <button onClick={() => toggleCompare(p.id)} className={`flex items-center gap-1.5 text-sm font-semibold px-3 py-2.5 rounded-xl border ${compare.includes(p.id) ? 'bg-blue-50 border-brand text-brand' : 'border-slate-200 bg-white text-slate-600'}`}><GitCompareArrows size={16} /> Compare</button>
          </div>
          <div className="grid sm:grid-cols-3 gap-2 mt-4">
            <button disabled={!inStock} onClick={() => addToCart(p, qty)} className="bg-brand hover:bg-branddark text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-40"><ShoppingCart size={18} /> Add to Cart</button>
            <button disabled={!inStock} onClick={() => { addToCart(p, qty); navigate('/checkout'); }} className="bg-ambercta hover:bg-yellow-400 text-navy font-extrabold py-3.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-40"><Zap size={18} /> Buy Now</button>
            <a href={waLink(whatsappMsg)} target="_blank" rel="noreferrer" className="bg-[#25D366] hover:bg-[#1eb856] text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2"><MessageCircle size={18} /> Order on WhatsApp</a>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 mt-5">
            <label className="text-sm font-bold text-navy flex items-center gap-2"><Truck size={16} className="text-brand" /> Delivery estimate — check your state</label>
            <div className="flex gap-2 mt-2">
              <select value={state} onChange={e => setState(e.target.value)} className="flex-1 border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white" aria-label="Select state">{NIGERIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}</select>
            </div>
            <p className="text-sm text-slate-600 mt-2">Home delivery to <strong>{state}</strong>: <strong className="text-navy">{fee === 0 ? 'Free' : formatNaira(fee)}</strong> · Estimated {state === 'Lagos' ? 'same day / next day' : '2–4 working days'} · <span className="text-emerald-600 font-semibold">Free on orders over ₦500,000</span> · Pickup at Alaba shop: Free</p>
            <p className="text-sm text-slate-600 mt-1 flex items-center gap-1.5"><ShieldCheck size={15} className="text-emerald-600" /> Warranty: {p.warranty || '12 months'}</p>
          </div>
          {specEntries.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-4 mt-4 overflow-hidden">
              <h3 className="font-display font-bold text-navy mb-2">Specifications</h3>
              <table className="w-full text-sm"><tbody>{specEntries.map(([k, v], i) => <tr key={k} className={i % 2 ? 'bg-slate-50' : ''}><td className="py-2 px-2 font-semibold text-slate-500 w-2/5">{k}</td><td className="py-2 px-2 text-slate-700">{String(v)}</td></tr>)}</tbody></table>
            </div>
          )}
          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 mt-4 text-sm text-slate-700">
            <h3 className="font-display font-bold text-navy flex items-center gap-2"><ShieldCheck size={17} className="text-brand" /> Warranty & Authenticity</h3>
            <p className="mt-1.5">{p.warranty || '12 months warranty against manufacturing defects. Keep your receipt and warranty card. Eskimi only sells sealed, genuine stock sourced from authorised distributors — no clones, no refurbished-as-new.'} See our <Link to="/warranty" className="text-brand font-semibold underline">Warranty & Returns policy</Link>.</p>
          </div>
        </div>
      </div>
      <section className="mt-12 grid lg:grid-cols-2 gap-6 items-start">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <h2 className="font-display text-xl font-extrabold text-navy">Customer Reviews ({reviews.length})</h2>
          {reviews.length === 0 ? <p className="text-sm text-slate-500 mt-3">No approved reviews yet. Be the first — verified purchasers can earn a Verified badge when their order email matches.</p> :
            <div className="space-y-4 mt-4">{reviews.map((r) => (
              <article key={r.id} className="border-b border-slate-100 pb-4 last:border-0">
                <div className="flex items-center gap-2 flex-wrap"><span className="font-bold text-navy text-sm">{r.user_name}</span>{r.verified && <span className="text-[11px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full flex items-center gap-0.5"><Check size={11} /> Verified Purchaser</span>}<span className="flex gap-0.5 ml-auto">{[1,2,3,4,5].map(i => <Star key={i} size={13} className={i <= r.rating ? 'text-ambercta fill-ambercta' : 'text-slate-300'} />)}</span></div>
                <p className="text-sm text-slate-600 mt-1.5">{r.comment}</p><p className="text-[11px] text-slate-400 mt-1">{new Date(r.created_at).toLocaleDateString('en-NG')}</p>
              </article>))}</div>}
        </div>
        <form onSubmit={submitReview} className="bg-white border border-slate-200 rounded-2xl p-5">
          <h3 className="font-display text-lg font-bold text-navy">Write a review</h3>
          {!user && <p className="text-xs text-slate-500 mt-1">You can review as guest; sign in with the email you ordered with to get the Verified Purchaser badge.</p>}
          <label className="block text-sm font-semibold text-slate-600 mt-3">Your name<input value={revName} onChange={e => setRevName(e.target.value)} className="mt-1 w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm" placeholder="Name" /></label>
          <label className="block text-sm font-semibold text-slate-600 mt-3">Rating<div className="flex gap-1 mt-1">{[1,2,3,4,5].map(i => <button type="button" key={i} onClick={() => setRevRating(i)} aria-label={`${i} stars`}><Star size={24} className={i <= revRating ? 'text-ambercta fill-ambercta' : 'text-slate-300'} /></button>)}</div></label>
          <label className="block text-sm font-semibold text-slate-600 mt-3">Review<textarea value={revComment} onChange={e => setRevComment(e.target.value)} required rows={3} className="mt-1 w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm" placeholder="What did you like? How was delivery & installation?" /></label>
          {revMsg && <p className="text-sm bg-blue-50 border border-blue-100 text-slate-700 rounded-xl px-3 py-2.5 mt-3" role="status">{revMsg}</p>}
          <button disabled={revBusy} className="mt-4 bg-navy text-white font-bold px-5 py-3 rounded-xl disabled:opacity-50">{revBusy ? 'Submitting…' : 'Submit Review'}</button>
        </form>
      </section>
      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-navy mb-4">Related Products</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{related.map((r) => <ProductCard key={r.id} product={r} />)}</div>
        </section>
      )}
    </main>
  );
}
