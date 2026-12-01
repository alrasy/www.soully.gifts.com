import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../app/chatgpt-auth';
import {DEMO_PRODUCTS} from './catalog';
import {InputError,text,kuwaitPhone,normalizeItems,normalizeRecipient,serializeProduct,validateProduct,ORDER_STATUSES} from './commerce';
export const DEFAULT_SETTINGS={country:'KW',currency:'KWD',whatsapp:'96560615429',live:false,deliveryFeeFils:2000 as number|null,cod:true,onlineRequested:true,onlineEnabled:false,instagram:'',tiktok:''};
function db(){if(!env.DB)throw new Error('Database unavailable');return env.DB;}
export const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function getSettings(){const row=await db().prepare("SELECT value FROM store_settings WHERE key = 'store'").first<{value:string}>();return row?{...DEFAULT_SETTINGS,...JSON.parse(row.value),onlineEnabled:false}:DEFAULT_SETTINGS;}
async function products(){const rows=await db().prepare('SELECT * FROM products ORDER BY cell, id').all();const merged=new Map(DEMO_PRODUCTS.map(p=>[p.id,p]));for(const row of rows.results){const product=serializeProduct(row);merged.set(product.id,product);}return [...merged.values()];}
export async function isAdmin(request:Request){const user=await getChatGPTUser();if(!user)return false;const email=env.SOULLY_ADMIN_EMAIL?.trim().toLowerCase();if(email&&user.email.toLowerCase()===email)return true;return import.meta.env.DEV&&['localhost','127.0.0.1','[::1]'].includes(new URL(request.url).hostname)&&user.userId==='local_seedy';}
function forbidden(){const err=new InputError('هذه الصفحة متاحة لصاحب المتجر فقط');err.status=403;return err;}
async function requireAdmin(request:Request){if(!await isAdmin(request))throw forbidden();}
async function payload(request:Request){if(!request.headers.get('content-type')?.includes('application/json'))throw new InputError('صيغة الطلب غير صالحة');const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)throw forbidden();const reader=request.body?.getReader();if(!reader)throw new InputError('الطلب فارغ');const chunks=[];let size=0;while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>32768){await reader.cancel();throw new InputError('حجم الطلب أكبر من المتاح');}chunks.push(value);}const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}try{return JSON.parse(new TextDecoder().decode(bytes));}catch{throw new InputError('تعذر قراءة الطلب');}}
async function hash(value:string){const buffer=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));return [...new Uint8Array(buffer)].map(b=>b.toString(16).padStart(2,'0')).join('');}
function serializeOrder(row:any){return{id:row.id,reference:row.reference,status:row.status,mode:row.mode,paymentMethod:row.payment_method,paymentStatus:row.payment_status,customerName:row.customer_name,customerPhone:row.customer_phone,recipient:JSON.parse(row.recipient_json),items:JSON.parse(row.items_json),subtotalFils:row.subtotal_fils,deliveryFils:row.delivery_fils,totalFils:row.total_fils,createdAt:row.created_at,updatedAt:row.updated_at};}
function socialURL(value:unknown,service:'instagram'|'tiktok'){
  const raw=text(value??'','رابط '+service,250,false);if(!raw)return '';
  let url:URL;try{url=new URL(raw);}catch{throw new InputError('تحقق من رابط '+service);}
  if(url.protocol!=='https:'||url.username||url.password||!([service+'.com','www.'+service+'.com'].includes(url.hostname)))throw new InputError('استخدم رابط '+service+' الرسمي الذي يبدأ بـ https');
  return url.href;
}
async function trackOrder(request:Request){
  const data=await payload(request);const reference=text(data.reference,'رقم الطلب',60).toUpperCase();const phone=kuwaitPhone(data.phone,'رقم هاتف طالب الهدية');
  const window=Math.floor(Date.now()/600000);const key=await hash('track:'+(request.headers.get('cf-connecting-ip')||'anonymous')+':'+window);
  const rate=await db().prepare('INSERT INTO order_rate_limits (key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').bind(key,(window+1)*600000).first<{count:number}>();
  if(rate&&rate.count>20){const error=new InputError('محاولات كثيرة. يرجى المحاولة لاحقًا.');error.status=429;throw error;}
  const row=await db().prepare('SELECT * FROM orders WHERE reference = ? AND customer_phone = ?').bind(reference,phone).first();
  if(!row)return json({error:'لم نعثر على طلب مطابق. تحقق من رقم الطلب ورقم هاتف طالب الهدية.'},404);
  return json({order:serializeOrder(row)});
}
async function createOrder(request:Request){
  const data=await payload(request);const settings=await getSettings();const preview=data.preview===true;
  if(!preview&&!settings.live)throw new InputError('المتجر في مرحلة التجهيز. يمكنك تجربة الطلب دون شراء فعلي.');
  if(!preview&&settings.deliveryFeeFils===null)throw new InputError('التوصيل غير متاح حاليًا');
  if(data.paymentMethod!=='cod')throw new InputError('الدفع الإلكتروني قيد التجهيز. اختر الدفع عند الاستلام.');
  if(!settings.cod)throw new InputError('الدفع عند الاستلام غير متاح حاليًا');
  if(data.consent!==true)throw new InputError('يرجى الموافقة على مشاركة تفاصيل الطلب مع المتجر');
  const requestKey=text(data.requestKey,'مرجع الطلب',100);if(!/^[a-zA-Z0-9_-]{16,100}$/.test(requestKey))throw new InputError('يرجى إعادة فتح خطوة الطلب');
  const recipient=normalizeRecipient(data.recipient);const customerName=text(data.customerName,'اسم طالب الهدية',80);const customerPhone=kuwaitPhone(data.customerPhone,'هاتف طالب الهدية');
  const items=normalizeItems(data.items,await products(),!preview);const subtotalFils=items.reduce((sum,item)=>sum+item.lineFils,0);const deliveryFils=settings.deliveryFeeFils;const totalFils=deliveryFils===null?null:subtotalFils+deliveryFils;
  const user=await getChatGPTUser();const requestHash=await hash(JSON.stringify({recipient,customerName,customerPhone,items,preview,paymentMethod:'cod'}));
  const existing=await db().prepare('SELECT * FROM orders WHERE request_key = ?').bind(requestKey).first();if(existing){if(existing.request_hash!==requestHash||existing.user_id!==(user?.userId??null))throw new InputError('هذا المرجع مرتبط بطلب مختلف. أعد فتح خطوة الطلب.');return json({order:serializeOrder(existing),whatsapp:settings.whatsapp},200);}
  const window=Math.floor(Date.now()/600000);const rateKey=await hash((request.headers.get('cf-connecting-ip')||user?.userId||'anonymous')+':'+window);
  const rate=await db().prepare('INSERT INTO order_rate_limits (key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').bind(rateKey,(window+1)*600000).first<{count:number}>();if(rate&&rate.count>12){const error=new InputError('وصلت إلى الحد المؤقت للطلبات. حاول لاحقًا.');error.status=429;throw error;}
  const id=crypto.randomUUID();const now=new Date().toISOString();const reference='SLY-'+new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuwait',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()).replaceAll('-','')+'-'+id.slice(0,8).toUpperCase();
  await db().prepare("INSERT INTO orders (id,reference,request_key,request_hash,user_id,status,mode,payment_method,payment_status,customer_name,customer_phone,recipient_json,items_json,subtotal_fils,delivery_fils,total_fils,created_at,updated_at) VALUES (?,?,?,?,?,'new',?,'cod','unpaid',?,?,?,?,?,?,?,?,?) ON CONFLICT(request_key) DO NOTHING").bind(id,reference,requestKey,requestHash,user?.userId??null,preview?'preview':'live',customerName,customerPhone,JSON.stringify(recipient),JSON.stringify(items),subtotalFils,deliveryFils,totalFils,now,now).run();
  const saved=await db().prepare('SELECT * FROM orders WHERE request_key = ?').bind(requestKey).first();if(!saved||saved.request_hash!==requestHash||saved.user_id!==(user?.userId??null))throw new InputError('تعذر حفظ الطلب، يرجى تحديث الصفحة');return json({order:serializeOrder(saved),whatsapp:settings.whatsapp},201);
}
export async function handleStore(request:Request){try{
  const path=new URL(request.url).pathname.replace(/^\/api\/store\/?/,'');const method=request.method;
  if(method==='GET'&&path==='catalog'){const settings=await getSettings();return json({products:(await products()).filter(p=>p.active&&(!settings.live||!p.demo)).map(p=>({...p,price:p.priceFils/1000})),settings,isAdmin:await isAdmin(request)});}
  if(method==='POST'&&path==='orders')return await createOrder(request);
  if(method==='POST'&&path==='track')return await trackOrder(request);
  if(path.startsWith('admin/')){await requireAdmin(request);
    if(method==='GET'&&path==='admin/overview'){const counts=await db().prepare('SELECT status,mode,COUNT(*) as count FROM orders GROUP BY status,mode').all();return json({counts:counts.results,settings:await getSettings(),products:await products()});}
    if(method==='GET'&&path==='admin/orders'){const url=new URL(request.url);const status=url.searchParams.get('status')||'';const mode=url.searchParams.get('mode')||'';const search=(url.searchParams.get('search')||'').trim().slice(0,100);if(status&&!ORDER_STATUSES.includes(status))throw new InputError('حالة غير صالحة');if(mode&&!['preview','live'].includes(mode))throw new InputError('نوع غير صالح');const rows=await db().prepare('SELECT * FROM orders WHERE (? = \'\' OR status = ?) AND (? = \'\' OR mode = ?) AND (? = \'\' OR reference LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ?) ORDER BY created_at DESC LIMIT 100').bind(status,status,mode,mode,search,'%'+search+'%','%'+search+'%','%'+search+'%').all();return json({orders:rows.results.map(serializeOrder)});}
    if(method==='PATCH'&&/^admin\/orders\/[a-f0-9-]{36}$/.test(path)){
      const data=await payload(request);const id=path.split('/')[2];const row=await db().prepare('SELECT * FROM orders WHERE id = ?').bind(id).first<any>();if(!row)return json({error:'الطلب غير موجود'},404);
      const status=data.status??row.status;if(!ORDER_STATUSES.includes(status))throw new InputError('حالة غير صالحة');
      const paymentStatus=data.paymentStatus??row.payment_status;if(!['unpaid','paid'].includes(paymentStatus))throw new InputError('حالة دفع غير صالحة');
      if(paymentStatus==='paid'&&(row.mode!=='live'||row.payment_method!=='cod'))throw new InputError('تسجيل التحصيل النقدي متاح للطلبات الفعلية النقدية فقط');
      const recipient=JSON.parse(row.recipient_json);
      if(data.delivery){recipient.courierName=text(data.delivery.courierName??'','اسم شركة التوصيل',80,false);recipient.trackingCode=text(data.delivery.trackingCode??'','رقم الشحنة',100,false);const trackingUrl=text(data.delivery.trackingUrl??'','رابط التتبع',400,false);if(trackingUrl){let url:URL;try{url=new URL(trackingUrl);}catch{throw new InputError('تحقق من رابط التتبع');}if(url.protocol!=='https:'||url.username||url.password)throw new InputError('رابط التتبع يجب أن يبدأ بـ https');}recipient.trackingUrl=trackingUrl;}
      await db().prepare('UPDATE orders SET status=?,payment_status=?,recipient_json=?,updated_at=? WHERE id=?').bind(status,paymentStatus,JSON.stringify(recipient),new Date().toISOString(),id).run();return json({ok:true});
    }
    if(method==='PATCH'&&path==='admin/product'){const p=validateProduct(await payload(request));await db().prepare('INSERT INTO products (id,name,category,kind,subtitle,description,price_fils,cell,tag,active,demo,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,category=excluded.category,kind=excluded.kind,subtitle=excluded.subtitle,description=excluded.description,price_fils=excluded.price_fils,cell=excluded.cell,tag=excluded.tag,active=excluded.active,demo=excluded.demo,updated_at=excluded.updated_at').bind(p.id,p.name,p.category,p.kind,p.subtitle,p.description,p.priceFils,p.cell,p.tag,p.active?1:0,p.demo?1:0,new Date().toISOString()).run();return json({product:p});}
    if(method==='PATCH'&&path==='admin/settings'){const input=await payload(request);const whatsapp=kuwaitPhone(input.whatsapp,'واتساب المتجر').replace('+','');const fee=input.deliveryFeeFils;if(fee!==null&&(!Number.isSafeInteger(fee)||fee<0||fee>50000))throw new InputError('تحقق من رسوم التوصيل');const previous=await getSettings();const next={...previous,...DEFAULT_SETTINGS,whatsapp,deliveryFeeFils:fee,live:input.live===true,cod:input.cod===true,instagram:input.instagram===undefined?previous.instagram:socialURL(input.instagram,'instagram'),tiktok:input.tiktok===undefined?previous.tiktok:socialURL(input.tiktok,'tiktok')};if(next.live){const ready=await db().prepare('SELECT COUNT(*) as count FROM products WHERE active=1 AND demo=0').first<{count:number}>();if(!ready?.count)throw new InputError('اعتمد منتجًا فعليًا واحدًا على الأقل قبل استقبال طلبات البيع');if(fee===null)throw new InputError('حدد رسوم التوصيل قبل استقبال طلبات البيع');if(!next.cod)throw new InputError('فعّل وسيلة دفع متاحة قبل استقبال الطلبات');}await db().prepare("INSERT INTO store_settings (key,value) VALUES ('store',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(JSON.stringify(next)).run();return json({settings:next});}
  }
  return json({error:'الصفحة غير موجودة'},404);
}catch(error){if(error instanceof InputError)return json({error:error.message},error.status);console.error('Store request failed');return json({error:'تعذرت العملية مؤقتًا. يرجى المحاولة لاحقًا.'},500);}}
