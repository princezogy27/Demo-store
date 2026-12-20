/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { apiPost } from '../lib/api';
import { productImage } from '../lib/format';
import type { CartItem, Product } from '../lib/types';

interface StoreValue {
  cart: CartItem[];
  addToCart: (product: Product, qty?: number) => void;
  removeFromCart: (id: number) => void;
  setQty: (id: number, qty: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  wishlist: number[];
  toggleWishlist: (id: number) => void;
  compare: number[];
  toggleCompare: (id: number) => void;
  recentlyViewed: number[];
  pushRecent: (id: number) => void;
  toast: string;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreValue>({
  cart: [], addToCart: () => {}, removeFromCart: () => {}, setQty: () => {}, clearCart: () => {},
  cartCount: 0, cartSubtotal: 0, wishlist: [], toggleWishlist: () => {}, compare: [], toggleCompare: () => {},
  recentlyViewed: [], pushRecent: () => {}, toast: '', showToast: () => {},
});
export const useStore = () => useContext(StoreContext);

function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<CartItem[]>(() => load<CartItem[]>('eskimi-cart', []));
  const [wishlist, setWishlist] = useState<number[]>(() => load<number[]>('eskimi-wishlist', []));
  const [compare, setCompare] = useState<number[]>(() => load<number[]>('eskimi-compare', []));
  const [recentlyViewed, setRecentlyViewed] = useState<number[]>(() => load<number[]>('eskimi-recent', []));
  const [toast, setToast] = useState('');
  useEffect(() => { localStorage.setItem('eskimi-cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => { localStorage.setItem('eskimi-wishlist', JSON.stringify(wishlist)); }, [wishlist]);
  useEffect(() => { localStorage.setItem('eskimi-compare', JSON.stringify(compare)); }, [compare]);
  useEffect(() => { localStorage.setItem('eskimi-recent', JSON.stringify(recentlyViewed)); }, [recentlyViewed]);
  function showToast(msg: string) { setToast(msg); setTimeout(() => setToast(''), 2600); }
  function addToCart(product: Product, qty = 1) {
    setCart(prev => {
      const ex = prev.find(i => i.id === product.id);
      if (ex) return prev.map(i => i.id === product.id ? { ...i, qty: i.qty + qty } : i);
      return [...prev, { id: product.id, name: product.name, slug: product.slug, price: Number(product.price), image: productImage(product), qty }];
    });
    showToast(`Added to cart: ${product.name}`);
  }
  function removeFromCart(id: number) { setCart(prev => prev.filter(i => i.id !== id)); }
  function setQty(id: number, qty: number) { setCart(prev => qty <= 0 ? prev.filter(i => i.id !== id) : prev.map(i => i.id === id ? { ...i, qty } : i)); }
  function clearCart() { setCart([]); }
  async function toggleWishlist(id: number) {
    const isIn = wishlist.includes(id);
    setWishlist(prev => isIn ? prev.filter(x => x !== id) : [...prev, id]);
    showToast(isIn ? 'Removed from wishlist' : 'Saved to wishlist');
    if (user?.email) {
      try { await apiPost('/api/wishlist', { key: user.email, productId: id }); } catch { /* wishlist stays local when offline */ }
    }
  }
  function toggleCompare(id: number) {
    setCompare(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length >= 3) { showToast('Compare holds up to 3 products'); return prev; }
      showToast('Added to compare (max 3)'); return [...prev, id];
    });
  }
  function pushRecent(id: number) { setRecentlyViewed(prev => [id, ...prev.filter(x => x !== id)].slice(0, 8)); }
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const cartSubtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const value: StoreValue = { cart, addToCart, removeFromCart, setQty, clearCart, cartCount, cartSubtotal, wishlist, toggleWishlist, compare, toggleCompare, recentlyViewed, pushRecent, toast, showToast };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
