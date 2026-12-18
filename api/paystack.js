import supabase from './db-client.js';
function cors(res){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, PUT, DELETE, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');}
export default async function handler(req,res){
  cors(res); if(req.method==='OPTIONS') return res.status(204).end();
  try{
    if(req.method!=='POST') return res.status(405).json({error:'Method not allowed'});
    const {action,email,amount,reference,orderNumber}=req.body||{};
    const secret=process.env.PAYSTACK_SECRET_KEY||process.env.VITE_PAYSTACK_PUBLIC_KEY||'';
    const hasRealSecret=secret&&secret.startsWith('sk_');
    if(action==='verify'){
      if(!reference) return res.status(400).json({error:'reference required'});
      if(reference.startsWith('ESKDEMO')) return res.status(200).json({verified:true,status:'success',reference,simulated:true});
      if(hasRealSecret){
        const r=await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,{headers:{Authorization:`Bearer ${secret}`}});
        const j=await r.json();
        if(j.data&&j.data.status==='success'){
          if(orderNumber) await supabase.from('orders').update({payment_status:'paid'}).eq('order_number',orderNumber);
          return res.status(200).json({verified:true,status:j.data.status,reference});
        }
        return res.status(200).json({verified:false,status:j.data?.status||'failed',reference});
      }
      return res.status(200).json({verified:true,status:'success',reference,simulated:true});
    }
    // initialize
    const ref=reference||('ESKDEMO'+Date.now());
    if(hasRealSecret){
      const r=await fetch('https://api.paystack.co/transaction/initialize',{method:'POST',headers:{Authorization:`Bearer ${secret}`,'Content-Type':'application/json'},body:JSON.stringify({email:email||'customer@eskimi.ng',amount:Math.round(Number(amount||0)*100),reference:ref,metadata:{orderNumber}})});
      const j=await r.json();
      if(!j.status) return res.status(500).json({error:j.message||'Paystack init failed'});
      return res.status(200).json({authorization_url:j.data.authorization_url,reference:j.data.reference,simulated:false});
    }
    return res.status(200).json({authorization_url:null,reference:ref,simulated:true,message:'Demo mode: no Paystack secret configured. Owner adds PAYSTACK_SECRET_KEY to enable live card/USSD payments. This demo payment can be confirmed instantly.'});
  }catch(err){console.error('paystack API',err);return res.status(500).json({error:err.message});}
}
