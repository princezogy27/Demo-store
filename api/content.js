import supabase from './db-client.js';
function cors(res){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, PUT, DELETE, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');}
async function isAdmin(req){
  const token=(req.headers.authorization||'').replace('Bearer ',''); if(!token) return false;
  const {data,error}=await supabase.auth.getUser(token); if(error||!data?.user) return false;
  if(data.user.email==='admin@eskimi.ng') return true;
  const {data:prof}=await supabase.from('profiles').select('role').eq('email',data.user.email).maybeSingle();
  return prof && ['admin','staff','owner'].includes(prof.role);
}
const MAP={categories:'categories',brands:'brands',hero:'hero_slides',coupons:'coupons',delivery:'delivery_zones'};
export default async function handler(req,res){
  cors(res); if(req.method==='OPTIONS') return res.status(204).end();
  try{
    const resource=(req.query&&req.query.resource)||'categories';
    if(resource==='settings'){
      if(req.method==='GET'){
        const {data,error}=await supabase.from('settings').select('*'); if(error) throw error;
        const obj={}; (data||[]).forEach(r=>{obj[r.key]=r.value;});
        return res.status(200).json(obj);
      }
      if(!(await isAdmin(req))) return res.status(401).json({error:'Admin required'});
      if(req.method==='POST'){
        const {key,value}=req.body||{};
        await supabase.from('settings').delete().eq('key',key);
        const {data,error}=await supabase.from('settings').insert({key,value:String(value)}).select().single();
        if(error) throw error; return res.status(201).json(data);
      }
      return res.status(405).json({error:'Method not allowed'});
    }
    const table=MAP[resource]; if(!table) return res.status(400).json({error:'Unknown resource'});
    if(req.method==='GET'){
      let q=supabase.from(table).select('*');
      if(resource==='hero') q=q.eq('active',true).order('sort_order',{ascending:true});
      else if(resource==='categories'||resource==='brands') q=q.order('name',{ascending:true});
      else if(resource==='delivery') q=q.order('state',{ascending:true});
      else q=q.order('id',{ascending:true});
      // admin may request all heroes including inactive
      if(resource==='hero' && req.query.all==='1' && (await isAdmin(req))) q=supabase.from(table).select('*').order('sort_order',{ascending:true});
      const {data,error}=await q; if(error) throw error; return res.status(200).json(data);
    }
    if(!(await isAdmin(req))) return res.status(401).json({error:'Admin required'});
    if(req.method==='POST'){
      const {data,error}=await supabase.from(table).insert(req.body).select().single(); if(error) throw error; return res.status(201).json(data);
    }
    if(req.method==='PUT'){
      const {id,...rest}=req.body||{};
      const {data,error}=await supabase.from(table).update(rest).eq('id',id).select().single(); if(error) throw error; return res.status(200).json(data);
    }
    if(req.method==='DELETE'){
      const {id}=req.body||{};
      const {error}=await supabase.from(table).delete().eq('id',id); if(error) throw error; return res.status(200).json({ok:true});
    }
    return res.status(405).json({error:'Method not allowed'});
  }catch(err){console.error('content API',err);return res.status(500).json({error:err.message});}
}
