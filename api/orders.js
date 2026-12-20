import supabase from './db-client.js';
import { cors, currentUser, adminUser } from './auth.js';

const digits = (s) => String(s || '').replace(/\D/g, '');
const cleanQty = (v) => {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, 100);
};

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const q = req.query || {};
      const user = await currentUser(req);
      const admin = await adminUser(req);

      if (q.orderNumber) {
        const { data, error } = await supabase.from('orders').select('*').eq('order_number', q.orderNumber).maybeSingle();
        if (error) throw error;
        if (!data) return res.status(404).json({ error: 'Order not found' });

        const phoneOk = !!q.phone && digits(data.phone) === digits(q.phone);
        const ownerOk = !!user && (data.user_id === user.id || (data.email && user.email && String(data.email).toLowerCase() === String(user.email).toLowerCase()));
        // A phone number must always match, unless the signed-in owner or an admin asks.
        if (!phoneOk && !ownerOk && !admin) {
          return res.status(404).json({ error: 'Order not found. Check the order number and phone number.' });
        }
        return res.status(200).json(data);
      }

      if (q.email) {
        if (!user) return res.status(401).json({ error: 'Sign in required to view your orders' });
        const wanted = String(q.email).toLowerCase();
        if (!admin && wanted !== String(user.email || '').toLowerCase()) {
          return res.status(403).json({ error: 'You can only view your own orders' });
        }
        const { data, error } = await supabase.from('orders').select('*').ilike('email', wanted).order('created_at', { ascending: false });
        if (error) throw error;
        return res.status(200).json(data);
      }

      if (!admin) return res.status(401).json({ error: 'Admin required' });
      let query = supabase.from('orders').select('*').order('created_at', { ascending: false });
      if (q.status) query = query.eq('status', q.status);
      query = query.limit(Math.min(Number(q.limit || 100), 200));
      const { data, error } = await query;
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const b = req.body || {};
      if (!b.items || !b.items.length) return res.status(400).json({ error: 'Cart is empty' });
      if (!b.name || !b.phone) return res.status(400).json({ error: 'Name and phone are required' });

      // Merge duplicate lines so stock is checked against the real quantity wanted.
      const wanted = {};
      for (const it of b.items) {
        const id = Number(it.productId || it.id);
        if (!Number.isFinite(id)) return res.status(400).json({ error: 'A product in your cart is not valid' });
        wanted[id] = (wanted[id] || 0) + cleanQty(it.qty);
      }
      const ids = Object.keys(wanted).map(Number);

      // Server-side price calculation — never trust client totals
      const { data: products, error: pErr } = await supabase.from('products').select('id,name,price,wholesale_price,stock').in('id', ids);
      if (pErr) throw pErr;
      const byId = {};
      (products || []).forEach((p) => { byId[p.id] = p; });

      const user = await currentUser(req);
      let isReseller = false;
      if (user) {
        const { data: prof } = await supabase.from('profiles').select('role,reseller_approved').eq('id', user.id).maybeSingle();
        if (prof && (prof.role === 'reseller' || prof.reseller_approved)) isReseller = true;
      }

      let subtotal = 0;
      const items = [];
      for (const id of ids) {
        const p = byId[id];
        const qty = wanted[id];
        if (!p) return res.status(400).json({ error: 'A product in your cart is no longer available' });
        if (Number(p.stock || 0) < qty) {
          return res.status(409).json({ error: `Not enough stock for ${p.name}. Only ${Number(p.stock || 0)} left.` });
        }
        const unit = isReseller && p.wholesale_price ? Number(p.wholesale_price) : Number(p.price);
        subtotal += unit * qty;
        items.push({ productId: p.id, name: p.name, price: unit, qty });
      }

      // Coupon validation server-side
      let discount = 0;
      let couponCode = null;
      if (b.couponCode) {
        const { data: cp } = await supabase.from('coupons').select('*').eq('code', String(b.couponCode).toUpperCase()).maybeSingle();
        if (cp && cp.active && (subtotal >= Number(cp.min_order || 0)) && (!cp.expires_at || new Date(cp.expires_at) > new Date())) {
          couponCode = cp.code;
          discount = cp.discount_type === 'percent'
            ? Math.round(subtotal * Number(cp.discount_value) / 100)
            : Math.min(Number(cp.discount_value), subtotal);
        }
      }

      // Delivery fee server-side
      let deliveryFee = 0;
      const method = b.deliveryMethod || 'home';
      if (method === 'home') {
        const { data: zones } = await supabase.from('delivery_zones').select('*');
        const zone = (zones || []).find((z) => z.state && b.state && z.state.toLowerCase() === String(b.state).toLowerCase());
        deliveryFee = zone ? Number(zone.fee) : 7000;
        const { data: setRows } = await supabase.from('settings').select('*').eq('key', 'free_delivery_threshold');
        const threshold = setRows && setRows[0] ? Number(setRows[0].value) : 500000;
        if (subtotal - discount >= threshold) deliveryFee = 0;
      }
      const total = subtotal - discount + deliveryFee;
      const orderNumber = 'ESK-2026-' + String(Date.now()).slice(-6);

      // Reserve stock atomically with the decrement_stock database function.
      // It only takes stock when enough is left, so two orders cannot oversell the same unit.
      const taken = [];
      for (const it of items) {
        const { data: newStock, error: sErr } = await supabase.rpc('decrement_stock', { p_product_id: it.productId, p_qty: it.qty });
        if (sErr) {
          await restoreStock(taken);
          throw sErr;
        }
        if (newStock === null || newStock === undefined) {
          await restoreStock(taken);
          return res.status(409).json({ error: `Not enough stock for ${byId[it.productId].name}. Please lower the quantity.` });
        }
        taken.push(it);
      }

      const payload = {
        order_number: orderNumber, user_id: user ? user.id : null, customer_name: b.name, phone: b.phone,
        email: b.email || (user ? user.email : '') || '', items, subtotal, delivery_fee: deliveryFee, discount, total,
        payment_method: b.paymentMethod || 'pod', payment_status: 'unpaid', status: 'Pending',
        address: b.address || '', state: b.state || '', lga: b.lga || '', delivery_method: method,
        coupon_code: couponCode, notes: b.notes || '',
      };
      const { data, error } = await supabase.from('orders').insert(payload).select().single();
      if (error) {
        await restoreStock(taken);
        throw error;
      }

      for (const it of taken) {
        await supabase.from('stock_logs').insert({ product_id: it.productId, change: -it.qty, reason: 'Order ' + orderNumber });
      }
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const admin = await adminUser(req);
      if (!admin) return res.status(401).json({ error: 'Admin required' });
      const { id, ...rest } = req.body || {};
      const allowed = {};
      ['status', 'payment_status', 'notes', 'delivery_fee', 'total'].forEach((k) => { if (rest[k] !== undefined) allowed[k] = rest[k]; });
      const { data, error } = await supabase.from('orders').update(allowed).eq('id', id).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('orders API', err);
    return res.status(500).json({ error: err.message });
  }
}

// Give back stock reserved earlier in the same request when the order fails.
async function restoreStock(taken) {
  for (const it of taken) {
    await supabase.rpc('increment_stock', { p_product_id: it.productId, p_qty: it.qty });
  }
}
