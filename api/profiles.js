import supabase from './db-client.js';
function cors(res){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, PUT, DELETE, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');}
async function currentUser(req){const t=(req.headers.authorization||'').replace('Bearer ','');if(!t)return null;const{data,error}=await supabase.auth.getUser(t);return(!error&&data?.user)?data.user:null;}
async function isAdmin(req){const u=await currentUser(req);if(!u)return false;if(u.email==='admin@eskimi.ng')return true;const{data}=await supabase.from('profiles').select('role').eq('email',u.email).maybeSingle();return data&&['admin','staff','owner'].includes(data.role);}
export default async function handler(req,res){
  cors(res); if(req.method==='OPTIONS') return res.status(204).end();
  try{
    if(req.method==='GET'){
      const q=req.query||{};
      if(q.list==='customers'){
        if(!(await isAdmin(req))) return res.status(401).json({error:'Admin required'});
        const {data,error}=await supabase.from('profiles').select('*').order('created_at',{ascending:false}).limit(200);
        if(error) throw error; return res.status(200).json(data);
      }
      if(q.email){ const {data,error}=await supabase.from('profiles').select('*').eq('email',q.email).maybeSingle(); if(error) throw error; return res.status(200).json(data); }
      if(q.id){ const {data,error}=await supabase.from('profiles').select('*').eq('id',q.id).maybeSingle(); if(error) throw error; return res.status(200).json(data); }
      return res.status(200).json(null);
    }
    if(req.method==='POST'){
      const b=req.body||{}; if(!b.email) return res.status(400).json({error:'email required'});
      const role=b.email==='admin@eskimi.ng'?'admin':(b.role||'customer');
      const payload={id:b.id||null,email:b.email,name:b.name||'',phone:b.phone||'',role,reseller_approved:b.email==='admin@eskimi.ng'?true:!!b.reseller_approved,reseller_requested:!!b.reseller_requested};
      if(!payload.id) delete payload.id;
      const {data:existing}=await supabase.from('profiles').select('*').eq('email',b.email).maybeSingle();
      if(existing){
        const upd={}; if(b.name)upd.name=b.name; if(b.phone)upd.phone=b.phone; if(b.reseller_requested!==undefined)upd.reseller_requested=b.reseller_requested; if(role==='admin')upd.role='admin';
        const {data,error}=await supabase.from('profiles').update(upd).eq('email',b.email).select().single(); if(error) throw error; return res.status(200).json(data);
      }
      const {data,error}=await supabase.from('profiles').insert(payload).select().single(); if(error) throw error; return res.status(201).json(data);
    }
    if(req.method==='PUT'){
      if(!(await isAdmin(req))) return res.status(401).json({error:'Admin required'});
      const {id,email,...rest}=req.body||{};
      let q=supabase.from('profiles').update(rest);
      q=id?q.eq('id',id):q.eq('email',email);
      const {data,error}=await q.select().single(); if(error) throw error; return res.status(200).json(data);
    }
    return res.status(405).json({error:'Method not allowed'});
  }catch(err){console.error('profiles API',err);return res.status(500).json({error:err.message});}
}
