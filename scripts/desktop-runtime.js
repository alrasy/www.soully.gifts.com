(function(){
  'use strict';
  if(location.protocol!=='file:'&&!(window.SOULLY_DESKTOP_MODE&&['localhost','127.0.0.1'].includes(location.hostname)))return;
  const seed=window.SOULLY_OFFLINE_SEED;
  const key='soully-desktop-demo-v1';
  let saved;try{saved=JSON.parse(localStorage.getItem(key)||'null');}catch{}
  let data=saved&&Array.isArray(saved.products)&&Array.isArray(saved.orders)?saved:{products:seed.products,orders:[],settings:seed.settings};
  data.settings={...seed.settings,...data.settings,live:false,onlineEnabled:false};
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(data));}catch{}};
  const result=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
  const originalFetch=window.fetch.bind(window);
  const phone=value=>'+965'+String(value||'').replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/\D/g,'').slice(-8);
  window.fetch=async function(input,options={}){
    const url=new URL(typeof input==='string'?input:input.url,'https://desktop.soully.local');
    if(!url.pathname.startsWith('/api/store/'))return originalFetch(input,options);
    const path=url.pathname.slice('/api/store/'.length);const method=(options.method||'GET').toUpperCase();let body={};try{body=JSON.parse(options.body||'{}');}catch{return result({error:'تعذر قراءة تفاصيل المعاينة'},400);}
    if(method==='GET'&&path==='catalog')return result({products:data.products.filter(p=>p.active).map(p=>({...p,price:p.priceFils/1000})),settings:data.settings,isAdmin:true});
    if(method==='POST'&&path==='orders'){
      const existing=data.orders.find(o=>o.requestKey===body.requestKey);if(existing)return result({order:existing,whatsapp:data.settings.whatsapp});
      if(!Array.isArray(body.items)||!body.items.length)return result({error:'أضف هدية أولًا'},400);
      const items=[];
      for(const item of body.items){const p=data.products.find(p=>p.id===item.id&&p.active);if(!p)return result({error:'المنتج غير موجود في المعاينة'},400);const extras=['flowers','gifts'].includes(p.category);const card=extras&&item.card===true;const balloons=extras&&item.balloons===true;const cardPrice=data.products.find(p=>p.id==='heart-card')?.priceFils||0;const balloonPrice=data.products.find(p=>p.id==='blush-balloons')?.priceFils||0;const qty=Math.max(1,Math.min(20,Math.floor(Number(item.qty)||1)));const unitFils=p.priceFils+(card?cardPrice:0)+(balloons?balloonPrice:0);items.push({id:p.id,name:p.name,category:p.category,cell:p.cell,qty,card,balloons,wrap:item.wrap||'kraft',message:String(item.message||'').slice(0,180),unitFils,lineFils:unitFils*qty});}
      const subtotalFils=items.reduce((sum,item)=>sum+item.lineFils,0);const id=crypto.randomUUID();const now=new Date().toISOString();const deliveryFils=data.settings.deliveryFeeFils;
      const order={id,requestKey:body.requestKey,reference:'LOCAL-'+id.slice(0,8).toUpperCase(),mode:'preview',status:'new',paymentMethod:'cod',paymentStatus:'unpaid',customerName:String(body.customerName||''),customerPhone:phone(body.customerPhone),recipient:{...body.recipient,phone:phone(body.recipient?.phone)},items,subtotalFils,deliveryFils,totalFils:deliveryFils===null?null:subtotalFils+deliveryFils,createdAt:now,updatedAt:now};data.orders.unshift(order);save();return result({order,whatsapp:data.settings.whatsapp},201);
    }
    if(method==='GET'&&path==='admin/overview'){const groups=new Map();for(const order of data.orders){const k=order.status+'-'+order.mode;const current=groups.get(k)||{status:order.status,mode:order.mode,count:0};current.count++;groups.set(k,current);}return result({counts:[...groups.values()],settings:data.settings,products:data.products});}
    if(method==='GET'&&path==='admin/orders'){const status=url.searchParams.get('status');const mode=url.searchParams.get('mode');const query=(url.searchParams.get('search')||'').trim();return result({orders:data.orders.filter(o=>(!status||o.status===status)&&(!mode||o.mode===mode)&&(!query||(o.reference+' '+o.customerName+' '+o.customerPhone).includes(query))).slice(0,100)});}
    if(method==='PATCH'&&path.startsWith('admin/orders/')){const order=data.orders.find(o=>o.id===path.split('/')[2]);if(!order)return result({error:'الطلب غير موجود في المعاينة'},404);order.status=body.status;order.updatedAt=new Date().toISOString();save();return result({ok:true});}
    if(method==='PATCH'&&path==='admin/product'){const product={...body,demo:body.demo!==false};const index=data.products.findIndex(p=>p.id===product.id);if(index<0)data.products.push(product);else data.products[index]=product;save();return result({product});}
    if(method==='PATCH'&&path==='admin/settings'){data.settings={...data.settings,...body,whatsapp:String(body.whatsapp||data.settings.whatsapp).replace(/\D/g,''),live:false,onlineEnabled:false};save();return result({settings:data.settings});}
    return result({error:'هذه العملية غير متاحة في نسخة المعاينة المحلية'},404);
  };
  document.addEventListener('DOMContentLoaded',()=>{const live=document.querySelector('[name="live"]');if(live){live.disabled=true;live.checked=false;}const status=document.querySelector('.preview-status');if(status)status.textContent='نسخة محلية · طلبات تجريبية';});
})();
