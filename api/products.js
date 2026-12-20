import supabase from './db-client.js';
import { cors, adminUser } from './auth.js';

// Keep only plain search characters. This stops commas, brackets and percent signs
// from changing the PostgREST filter used below.
function cleanSearch(raw) {
  return String(raw || '')
    .replace(/[^a-zA-Z0-9\s\-_.]/g, ' ')
    .replace(/[%_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const q = req.query || {};
      if (q.slug) {
        const { data, error } = await supabase.from('products').select('*, categories(name,slug), brands(name,slug)').eq('slug', q.slug).maybeSingle();
        if (error) throw error;
        if (!data) return res.status(404).json({ error: 'Product not found' });
        return res.status(200).json(data);
      }
      if (q.id) {
        const { data, error } = await supabase.from('products').select('*, categories(name,slug), brands(name,slug)').eq('id', q.id).maybeSingle();
        if (error) throw error;
        return res.status(200).json(data);
      }
      let query = supabase.from('products').select('*, categories(name,slug), brands(name,slug)', { count: 'exact' });
      if (q.category) query = query.eq('category_id', q.category);
      if (q.brand) query = query.eq('brand_id', q.brand);
      const search = cleanSearch(q.search);
      if (search) query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%,sku.ilike.%${search}%`);
      if (q.flag === 'hot') query = query.eq('is_hot', true);
      if (q.flag === 'new') query = query.eq('is_new', true);
      if (q.flag === 'featured') query = query.eq('featured', true);
      if (q.inStock === '1') query = query.gt('stock', 0);
      if (q.minPrice) query = query.gte('price', Number(q.minPrice));
      if (q.maxPrice) query = query.lte('price', Number(q.maxPrice));
      if (q.minRating) query = query.gte('rating', Number(q.minRating));
      if (q.sort === 'price_asc') query = query.order('price', { ascending: true });
      else if (q.sort === 'price_desc') query = query.order('price', { ascending: false });
      else if (q.sort === 'newest') query = query.order('created_at', { ascending: false });
      else if (q.sort === 'popular') query = query.order('rating', { ascending: false });
      else query = query.order('created_at', { ascending: false });
      const page = Math.max(1, Number(q.page || 1));
      const limit = Math.min(100, Math.max(1, Number(q.limit || 12)));
      const from = (page - 1) * limit;
      query = query.range(from, from + limit - 1);
      const { data, error, count } = await query;
      if (error) throw error;
      return res.status(200).json({ items: data, total: count || data.length, page, pages: Math.ceil((count || 0) / limit) || 1 });
    }

    const user = await adminUser(req);
    if (!user) return res.status(401).json({ error: 'Admin authorisation required' });

    if (req.method === 'POST') {
      const b = req.body || {};
      if (!b.name || !String(b.name).trim()) return res.status(400).json({ error: 'Product name is required' });
      const payload = {
        name: String(b.name).trim(),
        slug: b.slug || String(b.name).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-'),
        description: b.description || '',
        category_id: b.category_id ? Number(b.category_id) : null,
        brand_id: b.brand_id ? Number(b.brand_id) : null,
        price: Number(b.price || 0),
        old_price: b.old_price ? Number(b.old_price) : null,
        wholesale_price: b.wholesale_price ? Number(b.wholesale_price) : null,
        sku: b.sku || ('ESK-' + Date.now().toString().slice(-6)),
        stock: Math.max(0, Math.floor(Number(b.stock || 0))),
        images: Array.isArray(b.images) ? b.images : [],
        specs: b.specs && typeof b.specs === 'object' ? b.specs : {},
        warranty: b.warranty || '12 months warranty',
        featured: !!b.featured, is_hot: !!b.is_hot, is_new: !!b.is_new,
        rating: Number(b.rating || 0), review_count: Number(b.review_count || 0),
      };
      const { data, error } = await supabase.from('products').insert(payload).select().single();
      if (error) throw error;
      await supabase.from('stock_logs').insert({ product_id: data.id, change: payload.stock, reason: 'Initial stock' });
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const b = req.body || {};
      if (!b.id) return res.status(400).json({ error: 'Product id required' });

      if (b.stockDelta !== undefined) {
        const delta = Math.floor(Number(b.stockDelta));
        if (!Number.isFinite(delta) || delta === 0) return res.status(400).json({ error: 'stockDelta must be a non-zero number' });
        const fn = delta > 0 ? 'increment_stock' : 'decrement_stock';
        const { data: newStock, error: rErr } = await supabase.rpc(fn, { p_product_id: Number(b.id), p_qty: Math.abs(delta) });
        if (rErr) throw rErr;
        if (newStock === null || newStock === undefined) {
          return res.status(409).json({ error: 'Stock cannot go below zero' });
        }
        const { data, error } = await supabase.from('products').select('*, categories(name,slug), brands(name,slug)').eq('id', b.id).single();
        if (error) throw error;
        await supabase.from('stock_logs').insert({ product_id: b.id, change: delta, reason: b.reason || 'Stock adjustment' });
        return res.status(200).json(data);
      }

      // Only these product fields can be changed. Unknown keys are dropped.
      const allowedKeys = ['name', 'slug', 'description', 'category_id', 'brand_id', 'price', 'old_price', 'wholesale_price', 'sku', 'stock', 'images', 'specs', 'warranty', 'featured', 'is_hot', 'is_new', 'rating', 'review_count'];
      const payload = {};
      for (const k of allowedKeys) {
        if (b[k] === undefined) continue;
        let v = b[k];
        if (['category_id', 'brand_id'].includes(k)) v = v ? Number(v) : null;
        if (['price', 'old_price', 'wholesale_price', 'stock', 'rating', 'review_count'].includes(k)) {
          if (v === null || v === '') { if (['old_price', 'wholesale_price'].includes(k)) v = null; else continue; }
          else v = Number(v);
        }
        if (k === 'stock' && v !== null) v = Math.max(0, Math.floor(v));
        payload[k] = v;
      }
      if (Object.keys(payload).length === 0) return res.status(400).json({ error: 'Nothing to update' });
      const { data, error } = await supabase.from('products').update(payload).eq('id', b.id).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const { id } = req.body || {};
      if (!id) return res.status(400).json({ error: 'Product id required' });
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('products API', err);
    return res.status(500).json({ error: err.message });
  }
}
