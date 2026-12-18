import supabase from './db-client.js';
function cors(res){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, PUT, DELETE, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');}
async function isAdmin(req){const t=(req.headers.authorization||'').replace('Bearer ','');if(!t)return false;const{data,error}=await supabase.auth.getUser(t);if(error||!data?.user)return false;if(data.user.email==='admin@eskimi.ng')return true;const{data:p}=await supabase.from('profiles').select('role').eq('email',data.user.email).maybeSingle();return p&&['admin','staff','owner'].includes(p.role);}
export default async function handler(req,res){
  cors(res); if(req.method==='OPTIONS') return res.status(204).end();
  try{
    if(!(await isAdmin(req))) return res.status(401).json({error:'Admin required'});
    const today=new Date(); today.setHours(0,0,0,0);
    const [ordersRes,prodsRes,quotesRes]=await Promise.all([
      supabase.from('orders').select('*').order('created_at',{ascending:false}).limit(200),
      supabase.from('products').select('*').order('stock',{ascending:true}),
      supabase.from('quote_requests').select('*').eq('status','New')
    ]);
    if(ordersRes.error) throw ordersRes.error;
    const orders=ordersRes.data||[];
    const todays=orders.filter(o=>new Date(o.created_at)>=today);
    const revenue=todays.reduce((s,o)=>s+Number(o.total||0),0);
    const totalRevenue=orders.filter(o=>o.status!=='Cancelled').reduce((s,o)=>s+Number(o.total||0),0);
    const products=prodsRes.data||[];
    const lowStock=products.filter(p=>Number(p.stock)<=5);
    // top products by units sold in orders
    const sales={}; orders.forEach(o=>(o.items||[]).forEach(i=>{sales[i.name]=(sales[i.name]||0)+Number(i.qty||1);}));
    const topProducts=Object.entries(sales).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([name,qty])=>({name,qty}));
    return res.status(200).json({todayOrders:todays.length,todayRevenue:revenue,totalRevenue,totalOrders:orders.length,pendingOrders:orders.filter(o=>o.status==='Pending').length,lowStock,lowStockCount:lowStock.length,newQuotes:(quotesRes.data||[]).length,recentOrders:orders.slice(0,8),topProducts,totalProducts:products.length});
  }catch(err){console.error('stats API',err);return res.status(500).json({error:err.message});}
}
