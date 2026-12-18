import supabase from './db-client.js';
function cors(res){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, PUT, DELETE, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');}
export default async function handler(req,res){
  cors(res); if(req.method==='OPTIONS') return res.status(204).end();
  try{
    if(req.method==='GET'){
      const key=req.query.key; if(!key) return res.status(200).json([]);
      const {data,error}=await supabase.from('wishlist_items').select('*').eq('owner_key',key);
      if(error) throw error; return res.status(200).json(data);
    }
    if(req.method==='POST'){
      const {key,productId}=req.body||{};
      if(!key||!productId) return res.status(400).json({error:'key and productId required'});
      const {data:existing}=await supabase.from('wishlist_items').select('*').eq('owner_key',key).eq('product_id',Number(productId)).maybeSingle();
      if(existing){ await supabase.from('wishlist_items').delete().eq('id',existing.id); return res.status(200).json({removed:true}); }
      const {data,error}=await supabase.from('wishlist_items').insert({owner_key:key,product_id:Number(productId)}).select().single();
      if(error) throw error; return res.status(201).json({added:true,item:data});
    }
    if(req.method==='DELETE'){
      const {key,productId}=req.body||{};
      const {error}=await supabase.from('wishlist_items').delete().eq('owner_key',key).eq('product_id',Number(productId));
      if(error) throw error; return res.status(200).json({ok:true});
    }
    return res.status(405).json({error:'Method not allowed'});
  }catch(err){console.error('wishlist API',err);return res.status(500).json({error:err.message});}
}
