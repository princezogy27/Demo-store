import supabase from './db-client.js';
function cors(res){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, PUT, DELETE, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');}
async function currentUser(req){
  const token=(req.headers.authorization||'').replace('Bearer ',''); if(!token) return null;
  const {data,error}=await supabase.auth.getUser(token); return (!error&&data?.user)?data.user:null;
}
async function isAdmin(req){
  const u=await currentUser(req); if(!u) return false;
  if(u.email==='admin@eskimi.ng') return true;
  const {data}=await supabase.from('profiles').select('role').eq('email',u.email).maybeSingle();
  return data && ['admin','staff','owner'].includes(data.role);
}
export default async function handler(req,res){
  cors(res); if(req.method==='OPTIONS') return res.status(204).end();
  try{
    if(req.method==='GET'){
      const q=req.query||{};
      if(q.orderNumber){
        const {data,error}=await supabase.from('orders').select('*').eq('order_number',q.orderNumber).maybeSingle();
        if(error) throw error; if(!data) return res.status(404).json({error:'Order not found'});
        if(q.phone && String(data.phone).replace(/\D/g,'')!==String(q.phone).replace(/\D/g,'')) return res.status(404).json({error:'Phone number does not match this order'});
        return res.status(200).json(data);
      }
      if(q.email){
        const {data,error}=await supabase.from('orders').select('*').eq('email',q.email).order('created_at',{ascending:false});
        if(error) throw error; return res.status(200).json(data);
      }
      if(!(await isAdmin(req))) return res.status(401).json({error:'Admin required'});
      let query=supabase.from('orders').select('*').order('created_at',{ascending:false});
      if(q.status) query=query.eq('status',q.status);
      query=query.limit(Number(q.limit||100));
      const {data,error}=await query; if(error) throw error; return res.status(200).json(data);
    }
    if(req.method==='POST'){
      const b=req.body||{};
      if(!b.items||!b.items.length) return res.status(400).json({error:'Cart is empty'});
      if(!b.name||!b.phone) return res.status(400).json({error:'Name and phone are required'});
      // Server-side price calculation — never trust client totals
      const ids=b.items.map(i=>Number(i.productId||i.id));
      const {data:products,error:pErr}=await supabase.from('products').select('id,name,price,wholesale_price,stock').in('id',ids);
      if(pErr) throw pErr;
      const byId={}; (products||[]).forEach(p=>byId[p.id]=p);
      const user=await currentUser(req);
      let isReseller=false;
      if(user){ const {data:prof}=await supabase.from('profiles').select('*').eq('email',user.email).maybeSingle(); if(prof&&(prof.role==='reseller'||prof.reseller_approved)) isReseller=true; }
      let subtotal=0; const items=[];
      for(const it of b.items){
        const p=byId[Number(it.productId||it.id)]; if(!p) return res.status(400).json({error:'A product in your cart is no longer available'});
        const qty=Math.max(1,Number(it.qty||1));
        const unit=isReseller&&p.wholesale_price?p.wholesale_price:p.price;
        subtotal+=unit*qty;
        items.push({productId:p.id,name:p.name,price:unit,qty});
      }
      // Coupon validation server-side
      let discount=0, couponCode=null;
      if(b.couponCode){
        const {data:cp}=await supabase.from('coupons').select('*').eq('code',String(b.couponCode).toUpperCase()).maybeSingle();
        if(cp&&cp.active&&(subtotal>=Number(cp.min_order||0))&&(!cp.expires_at||new Date(cp.expires_at)>new Date())){
          couponCode=cp.code;
          discount=cp.discount_type==='percent'?Math.round(subtotal*Number(cp.discount_value)/100):Math.min(Number(cp.discount_value),subtotal);
        }
      }
      // Delivery fee server-side
      let deliveryFee=0;
      const method=b.deliveryMethod||'home';
      if(method==='home'){
        const {data:zones}=await supabase.from('delivery_zones').select('*');
        const zone=(zones||[]).find(z=>z.state&&b.state&&z.state.toLowerCase()===String(b.state).toLowerCase());
        deliveryFee=zone?Number(zone.fee):7000;
        const {data:setRows}=await supabase.from('settings').select('*').eq('key','free_delivery_threshold');
        const threshold=setRows&&setRows[0]?Number(setRows[0].value):500000;
        if(subtotal-discount>=threshold) deliveryFee=0;
      }
      const total=subtotal-discount+deliveryFee;
      const orderNumber='ESK-2026-'+String(Date.now()).slice(-6);
      const payload={order_number:orderNumber,user_id:user?user.id:null,customer_name:b.name,phone:b.phone,email:b.email||'',items,subtotal,delivery_fee:deliveryFee,discount,total,payment_method:b.paymentMethod||'pod',payment_status:'unpaid',status:'Pending',address:b.address||'',state:b.state||'',lga:b.lga||'',delivery_method:method,coupon_code:couponCode,notes:b.notes||''};
      const {data,error}=await supabase.from('orders').insert(payload).select().single();
      if(error) throw error;
      // Decrease stock + log
      for(const it of items){
        const p=byId[it.productId];
        await supabase.from('products').update({stock:Math.max(0,(p.stock||0)-it.qty)}).eq('id',it.productId);
        await supabase.from('stock_logs').insert({product_id:it.productId,change:-it.qty,reason:'Order '+orderNumber});
      }
      return res.status(201).json(data);
    }
    if(req.method==='PUT'){
      if(!(await isAdmin(req))) return res.status(401).json({error:'Admin required'});
      const {id,...rest}=req.body||{};
      const allowed={}; ['status','payment_status','notes','delivery_fee','total'].forEach(k=>{if(rest[k]!==undefined) allowed[k]=rest[k];});
      const {data,error}=await supabase.from('orders').update(allowed).eq('id',id).select().single();
      if(error) throw error; return res.status(200).json(data);
    }
    return res.status(405).json({error:'Method not allowed'});
  }catch(err){console.error('orders API',err);return res.status(500).json({error:err.message});}
}
