import supabase from './db-client.js';

const ADMIN_EMAIL = 'admin@eskimi.ng';
const ADMIN_ROLES = ['admin', 'staff', 'owner'];

export function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

export function bearerToken(req) {
  const header = (req.headers && req.headers.authorization) || '';
  if (!header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

export async function currentUser(req) {
  const token = bearerToken(req);
  if (!token) return null;
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data || !data.user) return null;
  return data.user;
}

// Returns the signed-in user when they are an admin, staff or owner, else null.
export async function adminUser(req) {
  const user = await currentUser(req);
  if (!user) return null;
  if (user.email === ADMIN_EMAIL) return user;
  const { data: byId } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (byId && ADMIN_ROLES.includes(byId.role)) return user;
  return null;
}

export function isAdminProfile(profile, email) {
  if (email === ADMIN_EMAIL) return true;
  return !!profile && ADMIN_ROLES.includes(profile.role);
}

export { ADMIN_EMAIL, ADMIN_ROLES };
