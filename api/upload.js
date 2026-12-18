import supabase from './db-client.js';
function cors(res){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, PUT, DELETE, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');}
export default async function handler(req,res){
  cors(res); if(req.method==='OPTIONS') return res.status(204).end();
  try{
    if(req.method!=='POST') return res.status(405).json({error:'Method not allowed'});
    const {fileName,fileBase64,contentType}=req.body||{};
    if(!fileBase64) return res.status(400).json({error:'fileBase64 required'});
    const safe=String(fileName||'image.jpg').replace(/[^a-zA-Z0-9._-]/g,'_');
    const path=Date.now()+'-'+safe;
    const buffer=Buffer.from(fileBase64,'base64');
    const {error}=await supabase.storage.from('eskimi-images').upload(path,buffer,{contentType:contentType||'image/jpeg',upsert:true});
    if(error) throw error;
    const {data}=supabase.storage.from('eskimi-images').getPublicUrl(path);
    return res.status(200).json({url:data.publicUrl});
  }catch(err){console.error('upload API',err);return res.status(500).json({error:err.message});}
}
