'use strict';
function syncGardenDetails(){if(typeof catalogReady!=='undefined'&&catalogReady){const delivery=document.querySelector('#garden-delivery');if(delivery)delivery.textContent=storeSettings.deliveryFeeFils===null?'الكويت · تفاصيل التوصيل في الطلب':'الكويت · التوصيل '+(storeSettings.deliveryFeeFils/1000).toLocaleString('ar-KW',{maximumFractionDigits:3})+' د.ك';}if(typeof state!=='undefined')document.querySelectorAll('.nav [data-category]').forEach(link=>link.classList.toggle('nav-current',link.dataset.category===state.filter));}
window.addEventListener('soully:catalog-ready',syncGardenDetails);
document.addEventListener('click',event=>{if(event.target.closest('[data-category],[data-filter]'))requestAnimationFrame(syncGardenDetails);});
syncGardenDetails();
