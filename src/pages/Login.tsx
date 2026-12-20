import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, User, Phone } from 'lucide-react';
import supabase from '../lib/supabase';
import { signInWithGoogle } from '../lib/googleAuth';
import { apiPost } from '../lib/api';
import { errorMessage } from '../lib/types';

export default function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [phone, setPhone] = useState(''); const [password, setPassword] = useState('');
  const [err, setErr] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setErr(''); setMsg(''); setBusy(true);
    try {
      if (mode === 'signup') {
        if (!name.trim()) throw new Error('Please enter your full name');
        if (password.length < 6) throw new Error('Password must be at least 6 characters');
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name, phone } } });
        if (error) throw error;
        if (data.user) { try { await apiPost('/api/profiles', { id: data.user.id, email, name, phone }); } catch { /* profile is created again on first sign in */ } }
        if (data.session) { setMsg('Account created — welcome to Eskimi!'); setTimeout(() => navigate('/account'), 700); }
        else setMsg('Account created! Check your email to confirm, then sign in.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate(email === 'admin@eskimi.ng' ? '/admin' : '/account');
      }
    } catch (er) { setErr(errorMessage(er, 'Authentication failed')); }
    finally { setBusy(false); }
  }
  return (
    <main className="max-w-md mx-auto px-4 py-10">
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm fade-up">
        <div className="text-center"><span className="bg-navy text-white font-display font-extrabold rounded-xl px-3 py-1.5 inline-block text-lg">E<span className="text-ambercta">.</span></span>
          <h1 className="font-display text-2xl font-extrabold text-navy mt-3">{mode === 'signin' ? 'Welcome Back' : 'Create Your Account'}</h1>
          <p className="text-sm text-slate-500 mt-1">Track orders, save addresses, wishlist & reseller prices.</p></div>
        <div className="grid grid-cols-2 bg-slate-100 rounded-xl p-1 mt-5">
          <button onClick={() => setMode('signin')} className={`py-2 rounded-lg text-sm font-bold ${mode === 'signin' ? 'bg-white shadow text-navy' : 'text-slate-500'}`}>Sign In</button>
          <button onClick={() => setMode('signup')} className={`py-2 rounded-lg text-sm font-bold ${mode === 'signup' ? 'bg-white shadow text-navy' : 'text-slate-500'}`}>Register</button>
        </div>
        <form onSubmit={submit} className="space-y-3 mt-5">
          {mode === 'signup' && <label className="block text-sm font-semibold text-slate-600">Full name *<span className="relative block mt-1"><User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={name} onChange={e => setName(e.target.value)} required placeholder="Adaeze Okafor" className="w-full border border-slate-300 rounded-xl pl-9 pr-3 py-3 text-sm" /></span></label>}
          <label className="block text-sm font-semibold text-slate-600">Email *<span className="relative block mt-1"><Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={email} onChange={e => setEmail(e.target.value)} required type="email" placeholder="you@example.com" className="w-full border border-slate-300 rounded-xl pl-9 pr-3 py-3 text-sm" /></span></label>
          {mode === 'signup' && <label className="block text-sm font-semibold text-slate-600">Phone / WhatsApp<span className="relative block mt-1"><Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={phone} onChange={e => setPhone(e.target.value)} placeholder="0801 234 5678" inputMode="tel" className="w-full border border-slate-300 rounded-xl pl-9 pr-3 py-3 text-sm" /></span><span className="block text-xs font-normal text-slate-400 mt-1">Saved to your profile so we can send order updates via WhatsApp.</span></label>}
          <label className="block text-sm font-semibold text-slate-600">Password *<span className="relative block mt-1"><Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={password} onChange={e => setPassword(e.target.value)} required type="password" placeholder="••••••••" className="w-full border border-slate-300 rounded-xl pl-9 pr-3 py-3 text-sm" /></span></label>
          {err && <p className="bg-red-50 border border-red-200 text-red-700 text-sm font-semibold rounded-xl px-3 py-2.5" role="alert">{err}</p>}
          {msg && <p className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-semibold rounded-xl px-3 py-2.5" role="status">{msg}</p>}
          <button disabled={busy} className="w-full bg-brand hover:bg-branddark text-white font-extrabold py-3.5 rounded-xl disabled:opacity-50">{busy ? 'Please wait…' : mode === 'signin' ? 'Sign In' : 'Create Account'}</button>
        </form>
        <div className="flex items-center gap-3 my-4"><span className="flex-1 border-t border-slate-200" /><span className="text-xs text-slate-400 font-semibold">OR</span><span className="flex-1 border-t border-slate-200" /></div>
        <button onClick={() => signInWithGoogle('Eskimi Electronics')} className="w-full border-2 border-slate-200 font-bold py-3 rounded-xl flex items-center justify-center gap-2 hover:border-slate-300"><span className="font-extrabold text-[#4285F4]">G</span> Continue with Google</button>
        <p className="text-xs text-slate-400 text-center mt-4">Protected checkout option: you can also checkout as guest without an account.</p>
        <p className="text-center mt-2"><Link to="/track" className="text-sm font-semibold text-brand">Track an order without signing in →</Link></p>
      </div>
    </main>
  );
}
