/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import supabase from '../lib/supabase';
import { apiGet, apiPost } from '../lib/api';
import type { Profile } from '../lib/types';

interface AuthValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  isAdmin: boolean;
  isReseller: boolean;
  setProfile: Dispatch<SetStateAction<Profile | null>>;
}

const AuthContext = createContext<AuthValue>({
  user: null, profile: null, session: null, loading: true, isAdmin: false, isReseller: false,
  setProfile: () => {},
});
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadProfile(u: User | null) {
    if (!u) { setProfile(null); return; }
    try {
      let p = await apiGet<Profile | null>(`/api/profiles?email=${encodeURIComponent(u.email || '')}`);
      if (!p) {
        const meta = u.user_metadata as { name?: string; phone?: string } | undefined;
        p = await apiPost<Profile>('/api/profiles', {
          id: u.id,
          email: u.email,
          name: meta?.name || (u.email || '').split('@')[0],
          phone: meta?.phone || '',
        });
      }
      setProfile(p);
    } catch (e) { console.warn('profile load', e); setProfile(null); }
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session); setUser(data.session?.user ?? null);
      await loadProfile(data.session?.user ?? null); setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange(async (_e, s) => {
      setSession(s); setUser(s?.user ?? null);
      await loadProfile(s?.user ?? null); setLoading(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const isAdmin = !!profile && ['admin', 'staff', 'owner'].includes(profile.role);
  const isReseller = !!profile && (!!profile.reseller_approved || profile.role === 'reseller');
  return <AuthContext.Provider value={{ user, session, profile, loading, isAdmin, isReseller, setProfile }}>{children}</AuthContext.Provider>;
}
