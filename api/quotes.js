import supabase from './db-client.js';
import { cors, adminUser } from './auth.js';
export default async function handler(req,res){
  cors(res); if(req.method==='OPTIONS') return res.status(204).end();
  try{
    if(req.method==='GET'){
      if(!(await adminUser(req))) return res.status(401).json({error:'Admin required'});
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
      if(!(await adminUser(req))) return res.status(401).json({error:'Admin required'});
      const {id,...rest}=req.body||{};
      const {data,error}=await supabase.from('quote_requests').update(rest).eq('id',id).select().single(); if(error) throw error; return res.status(200).json(data);
    }
    return res.status(405).json({error:'Method not allowed'});
  }catch(err){console.error('quotes API',err);return res.status(500).json({error:err.message});}
}
