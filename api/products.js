import supabase from './db-client.js';

function cors(res){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, PUT, DELETE, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');}
async function adminUser(req){
  const token=(req.headers.authorization||'').replace('Bearer ','');
  if(!token) return null;
  const {data,error}=await supabase.auth.getUser(token);
  if(error||!data?.user) return null;
  const user=data.user;
  if(user.email==='admin@eskimi.ng') return user;
  const {data:prof}=await supabase.from('profiles').select('*').eq('id',user.id).maybeSingle();
  if(prof && ['admin','staff','owner'].includes(prof.role)) return user;
  const {data:prof2}=await supabase.from('profiles').select('*').eq('email',user.email).maybeSingle();
  if(prof2 && ['admin','staff','owner'].includes(prof2.role)) return user;
  return null;
}

export default async function handler(req,res){
  cors(res); if(req.method==='OPTIONS') return res.status(204).end();
  try{
    if(req.method==='GET'){
      const q=req.query||{};
      if(q.slug){
        const {data,error}=await supabase.from('products').select('*, categories(name,slug), brands(name,slug)').eq('slug',q.slug).maybeSingle();
        if(error) throw error; if(!data) return res.status(404).json({error:'Product not found'});
        return res.status(200).json(data);
      }
      if(q.id){
        const {data,error}=await supabase.from('products').select('*, categories(name,slug), brands(name,slug)').eq('id',q.id).maybeSingle();
        if(error) throw error; return res.status(200).json(data);
      }
      let query=supabase.from('products').select('*, categories(name,slug), brands(name,slug)',{count:'exact'});
      if(q.category) query=query.eq('category_id',q.category);
      if(q.brand) query=query.eq('brand_id',q.brand);
      if(q.search) query=query.or(`name.ilike.%${q.search}%,description.ilike.%${q.search}%,sku.ilike.%${q.search}%`);
      if(q.flag==='hot') query=query.eq('is_hot',true);
      if(q.flag==='new') query=query.eq('is_new',true);
      if(q.flag==='featured') query=query.eq('featured',true);
      if(q.inStock==='1') query=query.gt('stock',0);
      if(q.minPrice) query=query.gte('price',Number(q.minPrice));
      if(q.maxPrice) query=query.lte('price',Number(q.maxPrice));
      if(q.minRating) query=query.gte('rating',Number(q.minRating));
      if(q.sort==='price_asc') query=query.order('price',{ascending:true});
      else if(q.sort==='price_desc') query=query.order('price',{ascending:false});
      else if(q.sort==='newest') query=query.order('created_at',{ascending:false});
      else if(q.sort==='popular') query=query.order('rating',{ascending:false});
      else query=query.order('created_at',{ascending:false});
      const page=Number(q.page||1), limit=Number(q.limit||12);
      const from=(page-1)*limit;
      query=query.range(from,from+limit-1);
      const {data,error,count}=await query;
      if(error) throw error;
      return res.status(200).json({items:data,total:count||data.length,page,pages:Math.ceil((count||0)/limit)||1});
    }
    const user=await adminUser(req);
    if(!user) return res.status(401).json({error:'Admin authorisation required'});
    if(req.method==='POST'){
      const b=req.body||{};
      const payload={name:b.name,slug:b.slug||b.name.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-'),description:b.description||'',category_id:b.category_id?Number(b.category_id):null,brand_id:b.brand_id?Number(b.brand_id):null,price:Number(b.price||0),old_price:b.old_price?Number(b.old_price):null,wholesale_price:b.wholesale_price?Number(b.wholesale_price):null,sku:b.sku||('ESK-'+Date.now().toString().slice(-6)),stock:Number(b.stock||0),images:b.images||[],specs:b.specs||{},warranty:b.warranty||'12 months warranty',featured:!!b.featured,is_hot:!!b.is_hot,is_new:!!b.is_new,rating:Number(b.rating||0),review_count:Number(b.review_count||0)};
      const {data,error}=await supabase.from('products').insert(payload).select().single();
      if(error) throw error;
      await supabase.from('stock_logs').insert({product_id:data.id,change:payload.stock,reason:'Initial stock'});
      return res.status(201).json(data);
    }
    if(req.method==='PUT'){
      const b=req.body||{};
      if(b.stockDelta!==undefined && b.id){
        const {data:p}=await supabase.from('products').select('stock').eq('id',b.id).single();
        const newStock=Math.max(0,(p?.stock||0)+Number(b.stockDelta));
        const {data,error}=await supabase.from('products').update({stock:newStock}).eq('id',b.id).select('*, categories(name,slug), brands(name,slug)').single();
        if(error) throw error;
        await supabase.from('stock_logs').insert({product_id:b.id,change:Number(b.stockDelta),reason:b.reason||'Stock adjustment'});
        return res.status(200).json(data);
      }
      const {id,...rest}=b;
      const payload={...rest};
      if(payload.category_id) payload.category_id=Number(payload.category_id);
      if(payload.brand_id) payload.brand_id=Number(payload.brand_id);
      if(payload.price!==undefined) payload.price=Number(payload.price);
      if(payload.old_price!==undefined) payload.old_price=payload.old_price?Number(payload.old_price):null;
      if(payload.wholesale_price!==undefined) payload.wholesale_price=payload.wholesale_price?Number(payload.wholesale_price):null;
      const {data,error}=await supabase.from('products').update(payload).eq('id',id).select().single();
      if(error) throw error;
      return res.status(200).json(data);
    }
    if(req.method==='DELETE'){
      const {id}=req.body||{};
      const {error}=await supabase.from('products').delete().eq('id',id);
      if(error) throw error;
      return res.status(200).json({ok:true});
    }
    return res.status(405).json({error:'Method not allowed'});
  }catch(err){console.error('products API',err);return res.status(500).json({error:err.message});}
}
