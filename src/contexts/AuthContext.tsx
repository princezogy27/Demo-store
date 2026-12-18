import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import supabase from '../lib/supabase';
import { apiGet, apiPost } from '../lib/api';

const AuthContext = createContext<any>({ user: null, profile: null, session: null, loading: true, isAdmin: false, isReseller: false });
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  async function loadProfile(u: any) {
    if (!u) { setProfile(null); return; }
    try {
      let p = await apiGet(`/api/profiles?email=${encodeURIComponent(u.email)}`);
      if (!p) {
        p = await apiPost('/api/profiles', { id: u.id, email: u.email, name: u.user_metadata?.name || u.email.split('@')[0], phone: u.user_metadata?.phone || '' });
      }
      setProfile(p);
    } catch (e) { console.warn('profile load', e); setProfile(null); }
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }: any) => {
      setSession(data.session); setUser(data.session?.user ?? null);
      await loadProfile(data.session?.user ?? null); setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange(async (_e: string, s: any) => {
      setSession(s); setUser(s?.user ?? null);
      await loadProfile(s?.user ?? null); setLoading(false);
    });
    return () => sub.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isAdmin = !!profile && ['admin', 'staff', 'owner'].includes(profile.role);
  const isReseller = !!profile && (!!profile.reseller_approved || profile.role === 'reseller');
  return <AuthContext.Provider value={{ user, session, profile, loading, isAdmin, isReseller, setProfile }}>{children}</AuthContext.Provider>;
}
