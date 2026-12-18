import supabase from './db-client.js';
function cors(res){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, PUT, DELETE, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');}
async function isAdmin(req){const t=(req.headers.authorization||'').replace('Bearer ','');if(!t)return false;const{data,error}=await supabase.auth.getUser(t);if(error||!data?.user)return false;if(data.user.email==='admin@eskimi.ng')return true;const{data:p}=await supabase.from('profiles').select('role').eq('email',data.user.email).maybeSingle();return p&&['admin','staff','owner'].includes(p.role);}
export default async function handler(req,res){
  cors(res); if(req.method==='OPTIONS') return res.status(204).end();
  try{
    if(req.method==='GET'){
      const q=req.query||{};
      let query=supabase.from('reviews').select('*').order('created_at',{ascending:false});
      if(q.productId) query=query.eq('product_id',q.productId).eq('approved',true);
      else if(q.all==='1'&&await isAdmin(req)) query=query.limit(100);
      else return res.status(400).json({error:'productId required'});
      const {data,error}=await query; if(error) throw error; return res.status(200).json(data);
    }
    if(req.method==='POST'){
      const b=req.body||{};
      if(!b.product_id||!b.rating||!b.comment) return res.status(400).json({error:'Rating and comment are required'});
      // Verified purchaser check: email must appear on a delivered/any order containing this product
      let verified=false;
      if(b.email){ const {data:ords}=await supabase.from('orders').select('items').eq('email',b.email); if((ords||[]).some(o=>(o.items||[]).some(i=>Number(i.productId)===Number(b.product_id)))) verified=true; }
      const {data,error}=await supabase.from('reviews').insert({product_id:Number(b.product_id),user_name:b.user_name||'Customer',email:b.email||'',rating:Number(b.rating),comment:b.comment,verified,approved:false}).select().single();
      if(error) throw error; return res.status(201).json(data);
    }
    if(req.method==='PUT'){
      if(!(await isAdmin(req))) return res.status(401).json({error:'Admin required'});
      const {id,...rest}=req.body||{};
      const {data,error}=await supabase.from('reviews').update(rest).eq('id',id).select().single(); if(error) throw error; return res.status(200).json(data);
    }
    if(req.method==='DELETE'){
      if(!(await isAdmin(req))) return res.status(401).json({error:'Admin required'});
      const {id}=req.body||{}; const {error}=await supabase.from('reviews').delete().eq('id',id); if(error) throw error; return res.status(200).json({ok:true});
    }
    return res.status(405).json({error:'Method not allowed'});
  }catch(err){console.error('reviews API',err);return res.status(500).json({error:err.message});}
}
