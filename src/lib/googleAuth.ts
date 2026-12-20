import supabase from './supabase';

const isMobile = () => /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

function buildGoogleUrl(appName: string) {
  const env = import.meta.env;
  const clientId = env.VITE_GOOGLE_CLIENT_ID;
  const redirectUri = env.VITE_GOOGLE_AUTH_PROXY;
  const supabaseUrl = env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!clientId || !redirectUri) return null;
  const state = btoa(JSON.stringify({ origin: window.location.origin, appName, supabaseUrl, supabaseAnonKey }));
  return `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=openid%20email%20profile&prompt=select_account&state=${encodeURIComponent(state)}`;
}

interface GoogleAuthMessage {
  type?: string;
  access_token?: string;
  refresh_token?: string;
}

export function signInWithGoogle(appName = 'Eskimi Electronics') {
  const url = buildGoogleUrl(appName);
  if (!url) { console.warn('[google-auth] Missing Google env vars'); return; }
  const popup = window.open(url, 'google-auth', isMobile() ? '' : 'width=500,height=600');
  const handler = async (event: MessageEvent) => {
    if (event.source !== popup) return;
    const data = event.data as GoogleAuthMessage | null;
    if (data?.type === 'google-auth-denied') { window.removeEventListener('message', handler); return; }
    if (data?.type !== 'google-auth-success' || !data.access_token || !data.refresh_token) return;
    window.removeEventListener('message', handler);
    const { error } = await supabase.auth.setSession({ access_token: data.access_token, refresh_token: data.refresh_token });
    if (error) console.error('[google-auth] setSession failed:', error.message);
  };
  window.addEventListener('message', handler);
}

export async function handleGoogleRedirect() {
  const fragment = new URLSearchParams(window.location.hash.slice(1));
  if (!fragment.has('google_auth_popup')) return;
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) { console.error('[google-auth] redirect failed:', error?.message); return; }
  window.close();
}
