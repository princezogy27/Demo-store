import { Link } from 'react-router-dom';
import { Phone, MapPin, Clock, MessageCircle, Mail, ShieldCheck } from 'lucide-react';
import { waLink, WHATSAPP_NUMBER } from '../lib/format';

export default function Footer() {
  return (
    <>
      <footer className="bg-navy text-white mt-14">
        <div className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2"><span className="bg-white text-navy font-display font-extrabold rounded-xl px-2.5 py-1.5 text-lg">E<span className="text-ambercta">.</span></span><span className="font-display font-extrabold">ESKIMI ELECTRONICS</span></div>
            <p className="text-sm text-blue-200 mt-3">Original. Guaranteed. Delivered. Genuine electronics from Alaba, Lagos — to homes, installers and resellers across Nigeria.</p>
            <p className="flex items-center gap-1.5 text-sm mt-4 text-blue-100"><MapPin size={15} className="text-ambercta shrink-0" /> Shop 12, Alaba International Market, Ojo, Lagos</p>
            <p className="flex items-center gap-1.5 text-sm mt-1.5 text-blue-100"><Phone size={15} className="text-ambercta shrink-0" /> 0801 234 5678</p>
            <p className="flex items-center gap-1.5 text-sm mt-1.5 text-blue-100"><Mail size={15} className="text-ambercta shrink-0" /> sales@eskimielectronics.ng</p>
            <p className="flex items-center gap-1.5 text-sm mt-1.5 text-blue-100"><Clock size={15} className="text-ambercta shrink-0" /> Mon–Sat 8:00am–7:00pm · Sun 12:00–6:00pm</p>
          </div>
          <div>
            <h4 className="font-display font-bold mb-3 text-ambercta">Shop</h4>
            <ul className="space-y-2 text-sm text-blue-100">
              <li><Link className="hover:text-white" to="/shop?category=1">CCTV & Security</Link></li>
              <li><Link className="hover:text-white" to="/shop?category=2">Power Solutions</Link></li>
              <li><Link className="hover:text-white" to="/shop?category=3">Cables & Networking</Link></li>
              <li><Link className="hover:text-white" to="/shop?category=4">TVs & Audio</Link></li>
              <li><Link className="hover:text-white" to="/shop?category=5">Phone Accessories</Link></li>
              <li><Link className="hover:text-white" to="/shop?flag=hot">Hot Deals</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-display font-bold mb-3 text-ambercta">Services & Support</h4>
            <ul className="space-y-2 text-sm text-blue-100">
              <li><Link className="hover:text-white" to="/services">CCTV Installation</Link></li>
              <li><Link className="hover:text-white" to="/services">Solar & Inverter Installation</Link></li>
              <li><Link className="hover:text-white" to="/wholesale">Wholesale / Resellers</Link></li>
              <li><Link className="hover:text-white" to="/track">Track Your Order</Link></li>
              <li><Link className="hover:text-white" to="/account">My Account</Link></li>
              <li><Link className="hover:text-white" to="/faq">FAQ</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-display font-bold mb-3 text-ambercta">Company & Policies</h4>
            <ul className="space-y-2 text-sm text-blue-100">
              <li><Link className="hover:text-white" to="/about">About Eskimi</Link></li>
              <li><Link className="hover:text-white" to="/contact">Contact Us</Link></li>
              <li><Link className="hover:text-white" to="/warranty">Warranty & Returns</Link></li>
              <li><Link className="hover:text-white" to="/delivery-policy">Delivery Policy</Link></li>
              <li><Link className="hover:text-white" to="/privacy">Privacy Policy</Link></li>
              <li><Link className="hover:text-white" to="/terms">Terms of Service</Link></li>
            </ul>
            <div className="flex items-center gap-1.5 mt-4 text-xs text-blue-200"><ShieldCheck size={14} className="text-emerald-400" /> Secure checkout · Paystack · Bank transfer · Pay on Delivery (selected areas)</div>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row gap-2 items-center justify-between text-xs text-blue-300">
            <span>© 2026 Eskimi Electronics (eskimielectronics). All rights reserved.</span>
            <span>Prices in NGN (₦)</span>
          </div>
        </div>
      </footer>
      <a href={waLink('Hello Eskimi Electronics, I need help with a product.')} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp" className="fixed bottom-5 right-4 z-50 bg-[#25D366] text-white rounded-full shadow-2xl p-3.5 hover:scale-110 transition flex items-center gap-2">
        <MessageCircle size={26} className="fill-white" />
        <span className="hidden sm:block text-sm font-bold pr-1">Chat with us</span>
      </a>
    </>
  );
}
