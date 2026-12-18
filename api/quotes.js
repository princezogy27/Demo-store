import supabase from './db-client.js';
function cors(res){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, PUT, DELETE, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');}
async function isAdmin(req){const t=(req.headers.authorization||'').replace('Bearer ','');if(!t)return false;const{data,error}=await supabase.auth.getUser(t);if(error||!data?.user)return false;if(data.user.email==='admin@eskimi.ng')return true;const{data:p}=await supabase.from('profiles').select('role').eq('email',data.user.email).maybeSingle();return p&&['admin','staff','owner'].includes(p.role);}
export default async function handler(req,res){
  cors(res); if(req.method==='OPTIONS') return res.status(204).end();
  try{
    if(req.method==='GET'){
      if(!(await isAdmin(req))) return res.status(401).json({error:'Admin required'});
      const {data,error}=await supabase.from('quote_requests').select('*').order('created_at',{ascending:false}).limit(100);
      if(error) throw error; return res.status(200).json(data);
    }
    if(req.method==='POST'){
      const b=req.body||{};
      if(!b.name||!b.phone) return res.status(400).json({error:'Name and phone are required'});
      const {data,error}=await supabase.from('quote_requests').insert({type:b.type||'general',name:b.name,business:b.business||'',phone:b.phone,email:b.email||'',items_needed:b.items_needed||'',quantity:b.quantity||'',message:b.message||'',status:'New'}).select().single();
      if(error) throw error; return res.status(201).json(data);
    }
    if(req.method==='PUT'){
      if(!(await isAdmin(req))) return res.status(401).json({error:'Admin required'});
      const {id,...rest}=req.body||{};
      const {data,error}=await supabase.from('quote_requests').update(rest).eq('id',id).select().single(); if(error) throw error; return res.status(200).json(data);
    }
    return res.status(405).json({error:'Method not allowed'});
  }catch(err){console.error('quotes API',err);return res.status(500).json({error:err.message});}
}
