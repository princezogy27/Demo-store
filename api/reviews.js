import supabase from './db-client.js';
import { cors, currentUser, adminUser } from './auth.js';

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const q = req.query || {};
      let query = supabase.from('reviews').select('*').order('created_at', { ascending: false });
      if (q.productId) {
        query = query.eq('product_id', q.productId).eq('approved', true);
      } else if (q.all === '1' && (await adminUser(req))) {
        query = query.limit(100);
      } else {
        return res.status(400).json({ error: 'productId required' });
      }
      const { data, error } = await query;
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const b = req.body || {};
      if (!b.product_id || !b.rating || !b.comment) return res.status(400).json({ error: 'Rating and comment are required' });
      const rating = Math.min(5, Math.max(1, Math.round(Number(b.rating))));

      // The verified badge is checked on the server from the signed-in user's own paid orders.
      // An email typed in the form is never trusted for the badge.
      const user = await currentUser(req);
      let verified = false;
      let email = typeof b.email === 'string' ? b.email : '';
      if (user && user.email) {
        email = user.email;
        const { data: orders } = await supabase
          .from('orders')
          .select('items,payment_status,user_id,email')
          .eq('payment_status', 'paid');
        verified = (orders || []).some((o) => {
          const mine = o.user_id === user.id || (o.email && String(o.email).toLowerCase() === String(user.email).toLowerCase());
          return mine && (o.items || []).some((i) => Number(i.productId) === Number(b.product_id));
        });
      }

      const { data, error } = await supabase.from('reviews').insert({
        product_id: Number(b.product_id),
        user_name: String(b.user_name || 'Customer').slice(0, 80),
        email,
        rating,
        comment: String(b.comment).slice(0, 2000),
        verified,
        approved: false,
      }).select().single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      if (!(await adminUser(req))) return res.status(401).json({ error: 'Admin required' });
      const { id, ...rest } = req.body || {};
      const allowed = {};
      if (rest.approved !== undefined) allowed.approved = !!rest.approved;
      if (rest.comment !== undefined) allowed.comment = String(rest.comment);
      if (rest.rating !== undefined) allowed.rating = Math.min(5, Math.max(1, Math.round(Number(rest.rating))));
      if (Object.keys(allowed).length === 0) return res.status(400).json({ error: 'Nothing to update' });
      const { data, error } = await supabase.from('reviews').update(allowed).eq('id', id).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      if (!(await adminUser(req))) return res.status(401).json({ error: 'Admin required' });
      const { id } = req.body || {};
      const { error } = await supabase.from('reviews').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('reviews API', err);
    return res.status(500).json({ error: err.message });
  }
}
