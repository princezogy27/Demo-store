import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { StoreProvider } from './contexts/StoreContext';
import { useStore } from './contexts/StoreContext';
import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout, { Confirmation } from './pages/Checkout';
import Track from './pages/Track';
import Login from './pages/Login';
import Account, { WishlistPage, ComparePage } from './pages/Account';
import Services from './pages/Services';
import Wholesale from './pages/Wholesale';
import Info from './pages/Info';
import Admin from './pages/Admin';
import { SearchX } from 'lucide-react';

function Toast() {
  const { toast } = useStore();
  if (!toast) return null;
  return <Link to="/cart" className="fixed bottom-24 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-navy text-white font-bold px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-2 fade-up max-w-[92vw]"><span className="truncate">{toast} — View Cart →</span></Link>;
}

function NotFound() {
  return <main className="max-w-3xl mx-auto px-4 py-20 text-center fade-up">
    <p className="font-display text-7xl font-extrabold text-navy">404</p>
    <span className="inline-block bg-amber-100 text-amber-800 text-xs font-extrabold px-3 py-1 rounded-full mt-2">PAGE NOT FOUND</span>
    <h1 className="font-display text-2xl font-bold text-navy mt-4">This page has gone offline</h1>
    <p className="text-slate-500 text-sm mt-2">The link may be old, or the product may have been removed. Search the shop or browse categories instead.</p>
    <div className="flex gap-2 justify-center mt-6 flex-wrap"><Link to="/shop" className="bg-brand text-white font-bold px-6 py-3 rounded-xl">Shop Electronics</Link><Link to="/" className="border-2 border-slate-200 bg-white font-bold px-6 py-3 rounded-xl">Go Home</Link></div>
    <p className="mt-6 text-xs text-slate-400 flex items-center justify-center gap-1"><SearchX size={13} /> Eskimi Electronics · Original. Guaranteed. Delivered.</p>
  </main>;
}

export default function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <BrowserRouter>
          <div className="min-h-screen flex flex-col bg-paper" style={{ background: '#F6F8FB' }}>
            <Header />
            <div className="flex-1">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/shop" element={<Shop />} />
                <Route path="/product/:slug" element={<ProductDetail />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/confirmation/:orderNumber" element={<Confirmation />} />
                <Route path="/track" element={<Track />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Login />} />
                <Route path="/account" element={<Account />} />
                <Route path="/wishlist" element={<WishlistPage />} />
                <Route path="/compare" element={<ComparePage />} />
                <Route path="/services" element={<Services />} />
                <Route path="/wholesale" element={<Wholesale />} />
                <Route path="/about" element={<Info />} />
                <Route path="/contact" element={<Info />} />
                <Route path="/faq" element={<Info />} />
                <Route path="/warranty" element={<Info />} />
                <Route path="/delivery-policy" element={<Info />} />
                <Route path="/privacy" element={<Info />} />
                <Route path="/terms" element={<Info />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </div>
            <Footer />
            <Toast />
          </div>
        </BrowserRouter>
      </StoreProvider>
    </AuthProvider>
  );
}
