import supabase from './db-client.js';
import { cors, currentUser, adminUser, ADMIN_EMAIL } from './auth.js';

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const q = req.query || {};
      const user = await currentUser(req);
      if (!user) return res.status(401).json({ error: 'Sign in required' });
      const admin = await adminUser(req);

      if (q.list === 'customers') {
        if (!admin) return res.status(401).json({ error: 'Admin required' });
        const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(200);
        if (error) throw error;
        return res.status(200).json(data);
      }
      if (q.email) {
        const wanted = String(q.email).toLowerCase();
        if (!admin && wanted !== String(user.email || '').toLowerCase()) {
          return res.status(403).json({ error: 'You can only view your own profile' });
        }
        const { data, error } = await supabase.from('profiles').select('*').ilike('email', wanted).maybeSingle();
        if (error) throw error;
        return res.status(200).json(data);
      }
      if (q.id) {
        if (!admin && String(q.id) !== user.id) {
          return res.status(403).json({ error: 'You can only view your own profile' });
        }
        const { data, error } = await supabase.from('profiles').select('*').eq('id', q.id).maybeSingle();
        if (error) throw error;
        return res.status(200).json(data);
      }
      return res.status(200).json(null);
    }

    if (req.method === 'POST') {
      // A profile can only be created or updated by its signed-in owner.
      // The id and email come from the verified Supabase session, never from the request body.
      const user = await currentUser(req);
      if (!user) return res.status(401).json({ error: 'Sign in required' });
      const b = req.body || {};
      const isOwnerEmail = user.email === ADMIN_EMAIL;

      const { data: existing } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
      if (existing) {
        const upd = {};
        if (typeof b.name === 'string') upd.name = b.name;
        if (typeof b.phone === 'string') upd.phone = b.phone;
        if (typeof b.reseller_requested === 'boolean') upd.reseller_requested = b.reseller_requested;
        // Only the owner email gets the admin role here. Everybody else keeps their role.
        if (isOwnerEmail) {
          upd.role = 'admin';
          upd.reseller_approved = true;
        }
        if (Object.keys(upd).length === 0) return res.status(200).json(existing);
        const { data, error } = await supabase.from('profiles').update(upd).eq('id', user.id).select().single();
        if (error) throw error;
        return res.status(200).json(data);
      }

      const payload = {
        id: user.id,
        email: user.email || '',
        name: typeof b.name === 'string' && b.name ? b.name : String(user.email || '').split('@')[0],
        phone: typeof b.phone === 'string' ? b.phone : '',
        // New accounts always start as customers. The owner email is the bootstrap admin.
        role: isOwnerEmail ? 'admin' : 'customer',
        reseller_approved: isOwnerEmail,
        reseller_requested: !isOwnerEmail && b.reseller_requested === true,
      };
      const { data, error } = await supabase.from('profiles').insert(payload).select().single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const admin = await adminUser(req);
      if (!admin) return res.status(401).json({ error: 'Admin required' });
      const { id, email, ...rest } = req.body || {};
      // Only these fields can be changed from the admin dashboard.
      const allowed = {};
      if (rest.name !== undefined) allowed.name = rest.name;
      if (rest.phone !== undefined) allowed.phone = rest.phone;
      if (rest.role !== undefined) {
        if (!['customer', 'reseller', 'staff', 'admin', 'owner'].includes(rest.role)) {
          return res.status(400).json({ error: 'Invalid role' });
        }
        allowed.role = rest.role;
      }
      if (rest.reseller_approved !== undefined) allowed.reseller_approved = !!rest.reseller_approved;
      if (rest.reseller_requested !== undefined) allowed.reseller_requested = !!rest.reseller_requested;
      if (Object.keys(allowed).length === 0) return res.status(400).json({ error: 'Nothing to update' });
      let q = supabase.from('profiles').update(allowed);
      q = id ? q.eq('id', id) : q.eq('email', email);
      const { data, error } = await q.select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('profiles API', err);
    return res.status(500).json({ error: err.message });
  }
}
