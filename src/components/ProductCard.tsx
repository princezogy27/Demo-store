import { Link } from 'react-router-dom';
import { Star, Heart, GitCompareArrows, ShoppingCart, Truck, ShieldCheck, BadgeCheck, Wrench } from 'lucide-react';
import { formatNaira, productImage } from '../lib/format';
import { useStore } from '../contexts/StoreContext';
import { useAuth } from '../contexts/AuthContext';
import type { Product } from '../lib/types';

export default function ProductCard({ product, layout = 'grid' }: { product: Product; layout?: string }) {
  const { addToCart, toggleWishlist, wishlist, toggleCompare, compare } = useStore();
  const { isReseller } = useAuth();
  const price = isReseller && product.wholesale_price ? Number(product.wholesale_price) : Number(product.price);
  const oldPrice = product.old_price ? Number(product.old_price) : null;
  const discount = oldPrice && oldPrice > Number(product.price) ? Math.round((1 - Number(product.price) / oldPrice) * 100) : 0;
  const inStock = Number(product.stock) > 0;
  const wished = wishlist.includes(product.id);
  const compared = compare.includes(product.id);
  const stars = Math.round(Number(product.rating || 0));
  const img = productImage(product);
  if (layout === 'list') {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-3 flex gap-4 hover:shadow-lg hover:-translate-y-0.5 transition fade-up">
        <Link to={`/product/${product.slug}`} className="shrink-0 w-28 h-28 sm:w-40 sm:h-40 rounded-xl overflow-hidden bg-slate-100">
          <img src={img} alt={product.name} loading="lazy" className="w-full h-full object-cover" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-1 mb-1">
            {product.is_hot && <span className="text-[11px] font-bold bg-red-600 text-white px-2 py-0.5 rounded-full">HOT DEAL</span>}
            {product.is_new && <span className="text-[11px] font-bold bg-emerald-600 text-white px-2 py-0.5 rounded-full">NEW</span>}
            <span className="text-[11px] font-bold bg-navy text-white px-2 py-0.5 rounded-full">ORIGINAL</span>
          </div>
          <Link to={`/product/${product.slug}`} className="font-display font-bold text-navy hover:text-brand leading-snug line-clamp-2">{product.name}</Link>
          <div className="text-xs text-slate-500 mt-0.5">{product.brands?.name || ''} · SKU {product.sku}</div>
          <div className="flex items-center gap-1 mt-1">{[1,2,3,4,5].map(i => <Star key={i} size={13} className={i <= stars ? 'text-ambercta fill-ambercta' : 'text-slate-300'} />)}<span className="text-xs text-slate-500">({product.review_count || 0})</span></div>
          <p className="text-sm text-slate-600 line-clamp-2 mt-1 hidden sm:block">{product.description}</p>
          <div className="flex flex-wrap items-end gap-2 mt-2">
            <span className="font-display text-xl font-extrabold text-navy">{formatNaira(price)}</span>
            {oldPrice && <span className="text-sm text-slate-400 line-through">{formatNaira(oldPrice)}</span>}
            {isReseller && product.wholesale_price && <span className="text-[11px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">RESELLER PRICE</span>}
          </div>
          <p className={`text-xs mt-1 font-semibold ${inStock ? 'text-emerald-600' : 'text-red-600'}`}>{inStock ? (Number(product.stock) <= 5 ? `Low stock — only ${product.stock} left` : 'In stock') : 'Out of stock'}</p>
          <div className="flex gap-2 mt-2">
            <button disabled={!inStock} onClick={() => addToCart(product)} className="bg-brand text-white font-semibold px-4 py-2 rounded-xl text-sm disabled:opacity-40 hover:bg-branddark">Add to Cart</button>
            <button onClick={() => toggleWishlist(product.id)} aria-label="Wishlist" className={`p-2 rounded-xl border ${wished ? 'bg-red-50 border-red-200 text-red-600' : 'border-slate-200 text-slate-500'}`}><Heart size={17} className={wished ? 'fill-red-500 text-red-500' : ''} /></button>
            <button onClick={() => toggleCompare(product.id)} aria-label="Compare" className={`p-2 rounded-xl border ${compared ? 'bg-blue-50 border-blue-200 text-brand' : 'border-slate-200 text-slate-500'}`}><GitCompareArrows size={17} /></button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-xl hover:-translate-y-1 transition group fade-up flex flex-col">
      <div className="relative">
        <Link to={`/product/${product.slug}`} aria-label={product.name}>
          <img src={img} alt={product.name} loading="lazy" className="w-full h-44 sm:h-52 object-cover group-hover:scale-105 transition duration-300" />
        </Link>
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {discount > 0 && <span className="text-[11px] font-extrabold bg-ambercta text-navy px-2 py-0.5 rounded-full">-{discount}%</span>}
          {product.is_hot && <span className="text-[11px] font-bold bg-red-600 text-white px-2 py-0.5 rounded-full">HOT DEAL</span>}
          {product.is_new && <span className="text-[11px] font-bold bg-emerald-600 text-white px-2 py-0.5 rounded-full">NEW</span>}
        </div>
        <button onClick={() => toggleWishlist(product.id)} aria-label="Add to wishlist" className="absolute top-2 right-2 bg-white/95 shadow rounded-full p-2">
          <Heart size={16} className={wished ? 'fill-red-500 text-red-500' : 'text-slate-500'} />
        </button>
        {!inStock && <span className="absolute bottom-2 left-2 text-[11px] font-bold bg-navy text-white px-2 py-1 rounded-full">OUT OF STOCK</span>}
      </div>
      <div className="p-3 flex flex-col flex-1">
        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">{product.brands?.name || product.categories?.name || ''}</div>
        <Link to={`/product/${product.slug}`} className="font-semibold text-navy leading-snug line-clamp-2 min-h-[2.6rem] hover:text-brand">{product.name}</Link>
        <div className="flex items-center gap-1 mt-1">
          {[1,2,3,4,5].map(i => <Star key={i} size={12} className={i <= stars ? 'text-ambercta fill-ambercta' : 'text-slate-300'} />)}
          <span className="text-[11px] text-slate-400">({product.review_count || 0})</span>
          <span className="ml-auto text-[11px] font-bold bg-blue-50 text-brand px-1.5 py-0.5 rounded flex items-center gap-0.5"><BadgeCheck size={11} /> ORIGINAL</span>
        </div>
        <div className="mt-2 flex items-baseline gap-2 flex-wrap">
          <span className="font-display font-extrabold text-navy">{formatNaira(price)}</span>
          {oldPrice && oldPrice > price && <span className="text-xs text-slate-400 line-through">{formatNaira(oldPrice)}</span>}
        </div>
        {isReseller && product.wholesale_price && <span className="text-[10px] font-bold text-emerald-700">Reseller price · Retail {formatNaira(product.price)}</span>}
        <p className={`text-[11px] font-semibold mt-0.5 ${inStock ? 'text-emerald-600' : 'text-red-600'}`}>{inStock ? (Number(product.stock) <= 5 ? `Low stock — ${product.stock} left` : 'In stock') : 'Out of stock'}</p>
        <div className="flex gap-1.5 mt-3 pt-1 mt-auto">
          <button disabled={!inStock} onClick={() => addToCart(product)} className="flex-1 bg-brand hover:bg-branddark text-white text-sm font-semibold py-2.5 rounded-xl disabled:opacity-40 flex items-center justify-center gap-1.5"><ShoppingCart size={15} /> Add</button>
          <button onClick={() => toggleCompare(product.id)} aria-label="Compare" className={`px-2.5 rounded-xl border ${compared ? 'bg-blue-50 border-brand text-brand' : 'border-slate-200 text-slate-400'}`}><GitCompareArrows size={16} /></button>
        </div>
      </div>
    </div>
  );
}

export function TrustStrip() {
  const items = [
    { Icon: BadgeCheck, title: 'Genuine Products', sub: 'Sourced from authorised distributors' },
    { Icon: ShieldCheck, title: 'Warranty Included', sub: 'Verified warranty on electronics' },
    { Icon: Truck, title: 'Nationwide Delivery', sub: 'Lagos same/next-day delivery' },
    { Icon: Wrench, title: 'Installation Available', sub: 'CCTV, solar and inverter installs' },
  ];
  return (
    <div className="bg-navy text-white">
      <div className="max-w-7xl mx-auto px-4 py-3 grid grid-cols-2 lg:grid-cols-4 gap-3">
        {items.map((it, i) => {
          const Icon = it.Icon;
          return (
            <div key={i} className="flex items-center gap-2.5">
              <span className="bg-white/10 rounded-xl p-2 text-ambercta"><Icon size={19} /></span>
              <span>
                <span className="block text-[13px] font-bold leading-tight">{it.title}</span>
                <span className="block text-[11px] text-blue-200 leading-tight">{it.sub}</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SkeletonCard() {
  return <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden"><div className="h-44 skeleton" /><div className="p-3 space-y-2"><div className="h-3 skeleton rounded w-3/4" /><div className="h-3 skeleton rounded w-1/2" /><div className="h-8 skeleton rounded" /></div></div>;
}
