import assert from 'node:assert/strict';
const base=process.env.SOULLY_TEST_ORIGIN||'http://127.0.0.1:5173';
if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw Error('Integration fixtures must stay on loopback.');
async function request(path,method='GET',body,cookie='',origin=base){const response=await fetch(base+'/api/store/'+path,{method,headers:{...(body?{'Content-Type':'application/json',Origin:origin}:{}),...(cookie?{Cookie:cookie}:{})},body:body?JSON.stringify(body):undefined});const raw=await response.text();let data;try{data=JSON.parse(raw);}catch{data={error:raw};}return{status:response.status,data};}
assert.equal((await request('admin/overview')).status,403);
const denied=await fetch(base+'/api/store/admin/overview',{headers:{'oai-authenticated-user-id':'local_seedy','oai-authenticated-user-email':'seedy@sites.test'}});
assert.equal(denied.status,403,'Client-supplied identity headers must not sign visitors in');
assert.equal(denied.headers.get('cache-control'),'private, no-store');
assert.equal(denied.headers.get('x-frame-options'),'DENY');
assert.equal(denied.headers.get('referrer-policy'),'no-referrer');
for(const body of ['null','[]','42']){
  const response=await fetch(base+'/api/store/track',{method:'POST',headers:{'Content-Type':'application/json'},body});
  assert.equal(response.status,400);
}
const foreign=await fetch(base+'/api/store/track',{method:'POST',headers:{'Content-Type':'application/json','Sec-Fetch-Site':'cross-site'},body:'{}'});
assert.equal(foreign.status,403);
const disguised=await fetch(base+'/api/store/track',{method:'POST',headers:{'Content-Type':'text/plain; application/json'},body:'{}'});
assert.equal(disguised.status,400);
const catalog=await request('catalog');assert.equal(catalog.status,200);assert.equal(catalog.data.settings.country,'KW');assert.equal(catalog.data.settings.currency,'KWD');assert.equal(catalog.data.products.length,19);
const fixture={requestKey:crypto.randomUUID(),preview:true,consent:true,customerName:'اختبار تكامل — غير فعلي',customerPhone:'00000000',paymentMethod:'cod',recipient:{name:'مستلم تجريبي',phone:'00000001',governorate:'حولي',area:'منطقة تجريبية',block:'1',street:'2',building:'3',hideSender:true},items:[{id:'rose-garden',qty:2,card:true,balloons:true,message:'رسالة اختبار فقط',unitFils:1,price:0}]};
const created=await request('orders','POST',fixture);assert.equal(created.status,201,JSON.stringify(created.data));assert.equal(created.data.order.subtotalFils,60000);assert.equal(created.data.order.mode,'preview');assert.equal(created.data.order.paymentStatus,'unpaid');assert.equal(created.data.order.recipient.hideSender,true);
assert.match(created.data.order.reference,/^SLY-\d{8}-[0-9A-F]{32}$/);
const repeated=await request('orders','POST',fixture);assert.equal(repeated.status,200);assert.equal(repeated.data.order.id,created.data.order.id);
const tracked=await request('track','POST',{reference:created.data.order.reference,phone:'٠٠٠٠٠٠٠٠'});assert.equal(tracked.status,200);assert.equal(tracked.data.order.id,created.data.order.id);
const wrongPhone=await request('track','POST',{reference:created.data.order.reference,phone:'00000002'});assert.equal(wrongPhone.status,404);assert.equal(wrongPhone.data.order,undefined);
assert.equal((await request('track','POST',{reference:created.data.order.reference,phone:'00000000'},'','https://other.invalid')).status,403);
assert.equal((await request('orders','POST',{...fixture,customerName:'بيانات مختلفة'})).status,400);
assert.equal((await request('orders','POST',{...fixture,requestKey:crypto.randomUUID(),preview:false})).status,400);
assert.equal((await request('orders','POST',{...fixture,requestKey:crypto.randomUUID(),paymentMethod:'online'})).status,400);
assert.equal((await request('orders','POST',{...fixture,requestKey:crypto.randomUUID(),items:[{id:'pajama-blush',qty:1}]})).status,400);
const customGift=await request('orders','POST',{...fixture,requestKey:crypto.randomUUID(),items:[{id:'pajama-blush',qty:1,size:'M',customization:'تغليف وردي باسم اختبار'}]});assert.equal(customGift.status,201);assert.equal(customGift.data.order.items[0].size,'M');assert.equal(customGift.data.order.items[0].customization,'تغليف وردي باسم اختبار');assert.equal(customGift.data.order.subtotalFils,18000);
assert.equal((await request('orders','POST',{...fixture,requestKey:crypto.randomUUID(),items:[{id:'rose-garden',qty:21}]})).status,400);
const login=await fetch(base+'/signin-with-chatgpt?return_to=/admin.html',{redirect:'manual'});const cookie=login.headers.getSetCookie().map(value=>value.split(';')[0]).join('; ');assert.ok(cookie,'Local sign-in did not set a cookie');
const overview=await request('admin/overview','GET',null,cookie);assert.equal(overview.status,200,JSON.stringify(overview.data));
const listing=await request('admin/orders?mode=preview','GET',null,cookie);assert.ok(listing.data.orders.some(order=>order.id===created.data.order.id));
assert.equal((await request('admin/orders/'+created.data.order.id,'PATCH',{status:'confirmed'})).status,403);
assert.equal((await request('admin/orders/'+created.data.order.id,'PATCH',{status:'confirmed'},cookie,'https://other.invalid')).status,403);
assert.equal((await request('admin/orders/'+created.data.order.id,'PATCH',{status:'confirmed'},cookie)).status,200);
assert.equal((await request('admin/orders/'+created.data.order.id,'PATCH',{paymentStatus:'paid'},cookie)).status,400);
assert.equal((await request('admin/orders/'+created.data.order.id,'PATCH',{delivery:{trackingUrl:'javascript:alert(1)'}},cookie)).status,400);
assert.equal((await request('admin/orders/'+created.data.order.id,'PATCH',{delivery:{courierName:'اختبار شحن محلي',trackingCode:'TEST-ONLY',trackingUrl:'https://example.com/test-only'}},cookie)).status,200);
const updated=await request('admin/orders?mode=preview','GET',null,cookie);assert.equal(updated.data.orders.find(order=>order.id===created.data.order.id).status,'confirmed');
const trackedUpdate=await request('track','POST',{reference:created.data.order.reference,phone:'00000000'});assert.equal(trackedUpdate.data.order.recipient.trackingCode,'TEST-ONLY');assert.equal(trackedUpdate.data.order.paymentStatus,'unpaid');
assert.equal((await request('admin/settings','PATCH',{...catalog.data.settings,instagram:'https://evil.invalid/account'},cookie)).status,400);
assert.equal((await request('admin/settings','PATCH',{whatsapp:'96560615429',deliveryFeeFils:null,cod:true,live:true},cookie)).status,400);
// Verify the cash-on-delivery flow on this isolated database, including pausing sales.
const approvedIds=['rose-garden','heart-card','blush-balloons'];
try{
  for(const product of catalog.data.products.filter(p=>approvedIds.includes(p.id))){
    assert.equal((await request('admin/product','PATCH',{...product,demo:false},cookie)).status,200);
  }
  assert.equal((await request('admin/settings','PATCH',{...catalog.data.settings,live:true,cod:true,deliveryFeeFils:2000},cookie)).status,200);
  const liveCatalog=await request('catalog');
  assert.equal(liveCatalog.data.settings.live,true);
  assert.equal(liveCatalog.data.products.length,3);
  assert.ok(liveCatalog.data.products.every(p=>!p.demo));
  const liveOrder=await request('orders','POST',{...fixture,requestKey:crypto.randomUUID(),preview:false});
  assert.equal(liveOrder.status,201,JSON.stringify(liveOrder.data));
  assert.equal(liveOrder.data.order.mode,'live');
  assert.equal(liveOrder.data.order.totalFils,62000);
  assert.equal(liveOrder.data.order.paymentStatus,'unpaid');
  assert.equal((await request('admin/orders/'+liveOrder.data.order.id,'PATCH',{status:'completed',paymentStatus:'paid'},cookie)).status,200);
  const paid=await request('track','POST',{reference:liveOrder.data.order.reference,phone:'00000000'});
  assert.equal(paid.data.order.paymentStatus,'paid');
  assert.equal(paid.data.order.status,'completed');
  assert.equal((await request('admin/settings','PATCH',{...catalog.data.settings,live:false},cookie)).status,200);
  assert.equal((await request('orders','POST',{...fixture,requestKey:crypto.randomUUID(),preview:false})).status,400);
}finally{
  await request('admin/settings','PATCH',{...catalog.data.settings,live:false},cookie);
  for(const product of catalog.data.products.filter(p=>approvedIds.includes(p.id)))await request('admin/product','PATCH',product,cookie);
}
let throttled=false;
for(let attempt=0;attempt<21;attempt++){
  const response=await request('track','POST',{reference:created.data.order.reference,phone:'00000002'});
  if(response.status===429){throttled=true;break;}
}
assert.ok(throttled,'Repeated tracking guesses must be rate limited');
console.log('Order integration passed: server prices, persistence, idempotency, protected administration, forged identity rejection, strict JSON, origin checks, headers, tracking throttling and launch guards.');
