'use strict';
let PRODUCTS = [
  {id:'rose-garden',name:'ورد الحديقة',kind:'باقة ورد',category:'flowers',cell:0,price:22.5,tag:'لمسة وردية',subtitle:'ورد وردي، وتغليف بروح الريف',description:'باقة توضيحية من الورد بدرجات الوردي الباهت مع أوراق الأوكالبتوس، ملفوفة بورق كرافت ورباط من الكتان. هدوء الحديقة في لفتة صغيرة.'},
  {id:'ivory-morning',name:'صباح عاجي',kind:'تنسيق ورد',category:'flowers',cell:1,price:18,tag:'بكل رقة',subtitle:'ورد عاجي في إناء ريفي',description:'تنسيق توضيحي يجمع الورد العاجي والزهور البيضاء الخفيفة في إناء خزفي، مستلهم من صباح هادئ في الريف الأوروبي.'},
  {id:'little-warmth',name:'سلة دفء',kind:'سلة هدايا',category:'gifts',cell:2,price:32,tag:'هدية من القلب',subtitle:'تفاصيل دافئة في سلة من الخوص',description:'فكرة سلة هدايا من الخوص تضم شمعة بتصميم بسيط وقطعة كتان مع ورد وردي. المحتويات المعروضة توضيحية ويمكن اعتماد تفاصيلها لاحقًا.'},
  {id:'sage-gift',name:'لفتة زيتونية',kind:'صندوق هدية',category:'gifts',cell:3,price:12,tag:'تفاصيل هادئة',subtitle:'صندوق عاجي ورباط زيتوني',description:'تصوّر لصندوق هدية بملمس ورقي، وشريطة زيتونية وغصن زهور مجففة. المحتوى والسعر للتوضيح، إلى أن تُعتمد تشكيلة المتجر.'},
  {id:'blush-balloons',name:'غيمة فرح',kind:'بالونات',category:'balloons',cell:4,price:5,tag:'للبهجة',subtitle:'ثلاث بالونات بدرجات هادئة',description:'مجموعة توضيحية من ثلاث بالونات باللونين الوردي الباهت والعاجي، تضيف لمسة احتفالية رقيقة إلى الهدية.'},
  {id:'heart-card',name:'كلمات من القلب',kind:'كارت إهداء',category:'cards',cell:5,price:2.5,tag:'بخط المشاعر',subtitle:'كارت نباتي لكلماتك الخاصة',description:'كارت إهداء بلون الورق العاجي ورسومات نباتية رقيقة، مع ظرف يكمّل تفاصيله. اكتب رسالتك لتظهر في ملخص هديتك.'}
];
const $ = (selector,root=document) => root.querySelector(selector);
const $$ = (selector,root=document) => [...root.querySelectorAll(selector)];
const money = value => Number(value).toFixed(3);
const escapeHTML = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const byId = id => PRODUCTS.find(p=>p.id===id);
const STORAGE_KEY = 'soully-store-v1';
let state = {cart:[],favorites:[],filter:'all',search:'',sort:'curated'};
let storageAvailable=true;
try {
  const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');
  state.favorites=Array.isArray(saved.favorites)?[...new Set(saved.favorites.filter(id=>typeof id==='string'&&/^[a-z0-9-]{1,70}$/.test(id)))]:[];
  state.cart=Array.isArray(saved.cart)?saved.cart.filter(item=>item&&typeof item.id==='string'&&/^[a-z0-9-]{1,70}$/.test(item.id)).slice(0,50).map((item,index)=>({key:String(item.key||'restored-'+index),id:item.id,qty:Math.max(1,Math.min(20,Math.floor(Number(item.qty)||1))),card:!!item.card,balloons:!!item.balloons,wrap:['kraft','linen','sage'].includes(item.wrap)?item.wrap:'kraft',message:typeof item.message==='string'?item.message.slice(0,180):''})):[];
}catch{storageAvailable=false;}
function saveState(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify({cart:state.cart,favorites:state.favorites}));}catch{if(storageAvailable){toast('السلة متاحة الآن، لكن تعذّر حفظها على هذا الجهاز.');storageAvailable=false;}}}
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('visible'),3100);}
function updateCounts(){const count=state.cart.reduce((s,i)=>s+i.qty,0);$('#cart-count').textContent=count;$('.cart-button').setAttribute('aria-label',`فتح سلة الهدايا — ${count} قطعة`);$('#favorite-count').textContent=state.favorites.length;$('#favorite-count').hidden=!state.favorites.length;}
function renderProducts(){
  let products=PRODUCTS.filter(p=>(state.filter==='all'||(state.filter==='favorites'?state.favorites.includes(p.id):p.category===state.filter))&&(!state.search||(p.name+' '+p.subtitle+' '+p.kind+' '+p.description).includes(state.search)));
  if(state.sort==='price-asc')products.sort((a,b)=>a.price-b.price);
  if(state.sort==='price-desc')products.sort((a,b)=>b.price-a.price);
  $('#product-grid').innerHTML=products.map(p=>`<article class="product-card"><button class="product-image-button" data-product="${p.id}" aria-label="استعرض ${escapeHTML(p.name)}"><div class="catalog-photo cell-${p.cell}" role="img" aria-label="${escapeHTML(p.name)}: ${escapeHTML(p.subtitle)}"></div><span class="product-badge">${escapeHTML(p.tag)}</span></button><button class="icon-button favorite-toggle ${state.favorites.includes(p.id)?'selected':''}" data-favorite="${p.id}" aria-label="${state.favorites.includes(p.id)?'إزالة':'إضافة'} ${escapeHTML(p.name)} ${state.favorites.includes(p.id)?'من':'إلى'} المفضلة" aria-pressed="${state.favorites.includes(p.id)}"><svg><use href="#i-heart"/></svg></button><div class="product-info"><div class="product-kind">${escapeHTML(p.kind)}</div><h3><button data-product="${p.id}">${escapeHTML(p.name)}</button></h3><p>${escapeHTML(p.subtitle)}</p><div class="product-price"><span>${money(p.price)}</span><small>د.ك</small></div><button class="quick-add" data-quick-add="${p.id}" aria-label="أضف ${escapeHTML(p.name)} للسلة">+</button></div></article>`).join('');
  $('#empty-results').hidden=!!products.length;
  $('#collection-count').textContent=`${products.length} لفتات جميلة`;
  $$('.filter-tab').forEach(btn=>{const active=btn.dataset.filter===state.filter;btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active));});
  updateCounts();
}
function setFilter(filter){state.filter=filter;state.search='';$('#search-input').value='';renderProducts();}
function openDialog(id){const dialog=$(id);if(!dialog.open)dialog.showModal();}
function closeDialog(id){$(id).close();}
let currentProduct=null;
let detailQuantity=1;
const WRAPS={kraft:'ورق كرافت ورباط كتان',linen:'ورق عاجي ورباط وردي',sage:'ورق عاجي ورباط زيتوني'};
const addonPrice=id=>byId(id)?.price??0;
function openProduct(id){
  const p=byId(id);if(!p)return;currentProduct=p;detailQuantity=1;
  const hasExtras=['flowers','gifts'].includes(p.category);
  $('#product-dialog-content').innerHTML=`<div class="product-detail"><div class="detail-photo catalog-photo cell-${p.cell}" role="img" aria-label="${escapeHTML(p.name)}"></div><div class="product-detail-copy"><div class="eyebrow">${escapeHTML(p.kind)} · مجموعة soully</div><h2 id="product-dialog-title">${escapeHTML(p.name)}</h2><div class="product-price"><span>${money(p.price)}</span><small>د.ك · سعر توضيحي</small></div><p class="detail-description">${escapeHTML(p.description)}</p>${hasExtras?`<label class="field-label" for="gift-wrap">لمسة التغليف <small>· ضمن السعر</small></label><select class="form-control" id="gift-wrap">${Object.entries(WRAPS).map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select><label class="field-label">أكمل الهدية</label><div class="add-on" ${byId('heart-card')?'':'hidden'}><label><input type="checkbox" id="addon-card">كارت إهداء نباتي</label><span>+ ${money(addonPrice('heart-card'))} د.ك</span></div><div class="add-on" ${byId('blush-balloons')?'':'hidden'}><label><input type="checkbox" id="addon-balloons">ثلاث بالونات هادئة</label><span>+ ${money(addonPrice('blush-balloons'))} د.ك</span></div>`:''}<div id="message-field" ${p.category==='cards'?'':'hidden'}><label class="field-label" for="gift-message">كلماتك لهم <small>· اختياري</small></label><textarea class="form-control" id="gift-message" maxlength="180" placeholder="لأنك تجعل الأيام أجمل…"></textarea><div class="character-count"><span id="message-length">0</span> / 180</div></div><div class="detail-footer"><div class="quantity-input"><button data-detail-qty="-1" aria-label="تقليل الكمية">−</button><output id="detail-quantity" aria-live="polite">1</output><button data-detail-qty="1" aria-label="زيادة الكمية">+</button></div><button class="button button-primary" data-action="add-customized">أضف للسلة <span id="detail-total">${money(p.price)}</span></button></div></div></div>`;
  $('#addon-card')?.addEventListener('change',()=>{$('#message-field').hidden=!$('#addon-card').checked;updateDetailTotal();});
  $('#addon-balloons')?.addEventListener('change',updateDetailTotal);
  $('#gift-message').addEventListener('input',event=>$('#message-length').textContent=event.target.value.length);
  openDialog('#product-dialog');
}
function updateDetailTotal(){if(!currentProduct)return;const unit=currentProduct.price+($('#addon-card')?.checked?addonPrice('heart-card'):0)+($('#addon-balloons')?.checked?addonPrice('blush-balloons'):0);$('#detail-total').textContent=money(unit*detailQuantity)+' د.ك';$('#detail-quantity').textContent=detailQuantity;}
function addItem(id,options={}){
  const item={id,qty:Math.max(1,Math.min(20,options.qty||1)),wrap:options.wrap||'kraft',card:!!options.card,balloons:!!options.balloons,message:options.message||''};
  const existing=state.cart.find(i=>i.id===item.id&&i.wrap===item.wrap&&i.card===item.card&&i.balloons===item.balloons&&i.message===item.message);
  if(existing){existing.qty=Math.min(20,existing.qty+item.qty);}else if(state.cart.length>=50){toast('وصلت السلة إلى الحد المتاح في المعاينة.');return;}else{item.key=globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);state.cart.push(item);}
  saveState();updateCounts();toast(`أُضيفت ${byId(id).name} إلى سلة هداياك ♡`);
}
const unitPrice=item=>byId(item.id).price+(item.card?addonPrice('heart-card'):0)+(item.balloons?addonPrice('blush-balloons'):0);
function renderCart(){
  if (typeof window.updateCheckoutState === "function") window.updateCheckoutState();
  $('#cart-title-count').textContent=`(${state.cart.reduce((s,i)=>s+i.qty,0)})`;
  if(!state.cart.length){$('#cart-content').innerHTML='<div class="empty-cart"><svg><use href="#i-bag"/></svg><h3>هنا تبدأ لفتة جميلة.</h3><p>أضف وردًا أو هدية لمن تحب.</p><button class="button button-primary" data-action="continue-shopping">اكتشف المجموعة </button></div>';$('#cart-footer').innerHTML='';return;}
  $('#cart-content').innerHTML=state.cart.map(item=>{const p=byId(item.id);return `<div class="cart-item"><div class="catalog-photo cell-${p.cell}" role="img" aria-label="${escapeHTML(p.name)}"></div><div><h3>${escapeHTML(p.name)}</h3>${['flowers','gifts'].includes(p.category)?`<p>${WRAPS[item.wrap]}</p>`:''}${item.card?'<p>+ كارت إهداء نباتي</p>':''}${item.balloons?'<p>+ ثلاث بالونات هادئة</p>':''}${item.message?`<p>«${escapeHTML(item.message)}»</p>`:''}<div class="price">${money(unitPrice(item)*item.qty)} د.ك</div><div class="cart-item-controls"><div class="quantity-input"><button data-cart-qty="${escapeHTML(item.key)}" data-delta="-1" aria-label="تقليل كمية ${escapeHTML(p.name)}">−</button><output>${item.qty}</output><button data-cart-qty="${escapeHTML(item.key)}" data-delta="1" aria-label="زيادة كمية ${escapeHTML(p.name)}">+</button></div><button class="remove-item" data-remove="${escapeHTML(item.key)}">إزالة</button></div></div></div>`;}).join('');
  const total=state.cart.reduce((s,i)=>s+unitPrice(i)*i.qty,0);
  $('#cart-footer').innerHTML=`<div class="cart-footer"><div class="cart-total"><span>إجمالي هداياك</span><span>${money(total)} د.ك</span></div><p>${storeSettings.live?"تُعرض رسوم التوصيل في الخطوة التالية. الدفع عند الاستلام متاح.":"معاينة تجريبية: يمكنك تسجيل طلب تجريبي في لوحة المتجر، دون شراء أو توصيل فعلي."}</p><button class="button button-primary" data-action="checkout">متابعة تفاصيل الهدية <span></span></button><button class="button" data-action="download-summary">حفظ ملخص الهدية </button><button class="button" data-action="continue-shopping">أكمل اختيار هداياك </button></div>`;
}
function downloadSummary(){
  if(!state.cart.length)return;
  const lines=['soully — ملخص هدية تجريبي','هذا الملخص ليس طلب شراء ولم يُرسل إلى متجر.','المنتجات والأسعار توضيحية بالدينار الكويتي.',''];
  state.cart.forEach((item,index)=>{const p=byId(item.id);lines.push(`${index+1}. ${escapeHTML(p.name)} × ${item.qty}`);if(['flowers','gifts'].includes(p.category))lines.push('التغليف: '+WRAPS[item.wrap]);if(item.card)lines.push('إضافة: كارت إهداء');if(item.balloons)lines.push('إضافة: ثلاث بالونات');if(item.message)lines.push('الرسالة: '+item.message);lines.push('المجموع: '+money(unitPrice(item)*item.qty)+' د.ك','');});
  lines.push('الإجمالي التوضيحي: '+money(state.cart.reduce((s,i)=>s+unitPrice(i)*i.qty,0))+' د.ك');
  const url=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\n')],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='soully-gift-summary.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('حُفظ ملخص هديتك على جهازك.');
}
document.addEventListener('click',event=>{
  const category=event.target.closest('[data-category]');if(category){setFilter(category.dataset.category);return;}
  const filter=event.target.closest('[data-filter]');if(filter){setFilter(filter.dataset.filter);return;}
  const product=event.target.closest('[data-product]');if(product){openProduct(product.dataset.product);return;}
  const favorite=event.target.closest('[data-favorite]');if(favorite){const id=favorite.dataset.favorite;state.favorites=state.favorites.includes(id)?state.favorites.filter(x=>x!==id):[...state.favorites,id];saveState();renderProducts();return;}
  const quick=event.target.closest('[data-quick-add]');if(quick){addItem(quick.dataset.quickAdd);return;}
  const detailQty=event.target.closest('[data-detail-qty]');if(detailQty){detailQuantity=Math.max(1,Math.min(20,detailQuantity+Number(detailQty.dataset.detailQty)));updateDetailTotal();return;}
  const cartQty=event.target.closest('[data-cart-qty]');if(cartQty){const item=state.cart.find(i=>i.key===cartQty.dataset.cartQty);if(item){item.qty=Math.max(1,Math.min(20,item.qty+Number(cartQty.dataset.delta)));saveState();updateCounts();renderCart();}return;}
  const remove=event.target.closest('[data-remove]');if(remove){state.cart=state.cart.filter(i=>i.key!==remove.dataset.remove);saveState();updateCounts();renderCart();return;}
  const action=event.target.closest('[data-action]')?.dataset.action;
  switch(action){
    case 'cart':if(!catalogReady){toast('جارٍ تحميل المجموعة. إذا طال الانتظار، حدّث الصفحة.');break;}renderCart();openDialog('#cart-dialog');break;
    case 'close-cart':closeDialog('#cart-dialog');break;
    case 'close-product':closeDialog('#product-dialog');break;
    case 'favorites':setFilter('favorites');$('#shop').scrollIntoView({behavior:'smooth'});break;
    case 'search':$('#search-row').hidden=false;$('#shop').scrollIntoView({behavior:'smooth'});$('#search-input').focus({preventScroll:true});break;
    case 'clear-search':state.search='';$('#search-input').value='';renderProducts();$('#search-input').focus();break;
    case 'reset':setFilter('all');break;
    case 'build-gift':openProduct('rose-garden');break;
    case 'add-customized':if(currentProduct){const card=!!$('#addon-card')?.checked;addItem(currentProduct.id,{qty:detailQuantity,wrap:$('#gift-wrap')?.value||'kraft',card,balloons:!!$('#addon-balloons')?.checked,message:card||currentProduct.category==='cards'?$('#gift-message').value.trim():''});closeDialog('#product-dialog');}break;
    case 'continue-shopping':closeDialog('#cart-dialog');$('#shop').scrollIntoView({behavior:'smooth'});break;
    case 'download-summary':downloadSummary();break;
    case 'info':openDialog('#info-dialog');break;
    case 'close-info':closeDialog('#info-dialog');break;
  }
});
$('#search-input').addEventListener('input',event=>{state.search=event.target.value.trim();renderProducts();});
$('#sort').addEventListener('change',event=>{state.sort=event.target.value;renderProducts();});
$$('dialog').forEach(dialog=>dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}}));
$('#year').textContent=new Date().getFullYear();
renderProducts();

let storeSettings={live:false,currency:"KWD",country:"KW",whatsapp:"96560615429",cod:true,onlineEnabled:false,deliveryFeeFils:null};
let catalogReady=false;
async function loadCatalog(){try{const response=await fetch("/api/store/catalog",{cache:"no-store"});if(!response.ok)throw Error();const data=await response.json();PRODUCTS=data.products;storeSettings=data.settings;catalogReady=true;window.dispatchEvent(new Event("soully:catalog-ready"));for(const item of state.cart){if(item.card&&!byId('heart-card')){item.card=false;item.message='';}if(item.balloons&&!byId('blush-balloons'))item.balloons=false;}const contact=document.querySelector('a[href^="https://wa.me/"]');if(contact)contact.href='https://wa.me/'+storeSettings.whatsapp;const oldCount=state.cart.length;state.cart=state.cart.filter(item=>byId(item.id));if(oldCount!==state.cart.length){saveState();toast("حُدّثت السلة حسب المنتجات المتاحة.");}renderProducts();document.querySelector(".demo-note").hidden=storeSettings.live;document.querySelector(".preview-status").innerHTML=storeSettings.live?"<i></i> الكويت · د.ك":"<i></i> معاينة · الكويت";const adminLink=document.querySelector("#admin-link");if(adminLink)adminLink.hidden=!data.isAdmin;}catch{catalogReady=false;}}
loadCatalog();
