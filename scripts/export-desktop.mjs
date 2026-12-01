import fs from 'node:fs';
import path from 'node:path';
import {DEMO_PRODUCTS} from '../lib/catalog.ts';
const output=path.resolve(process.argv[2]||'../delivery/soully-website');
const workspace=path.resolve('..');
if(!output.startsWith(workspace+path.sep)||output===process.cwd())throw Error('Desktop preview staging must remain inside the workspace.');
if(fs.existsSync(output))throw Error('Keep the existing delivery; choose a new staging directory.');
fs.cpSync('public',output,{recursive:true});
const seed={products:DEMO_PRODUCTS,settings:{country:'KW',currency:'KWD',whatsapp:'96560615429',live:false,cod:true,onlineEnabled:false,onlineRequested:true,deliveryFeeFils:2000}};
const runtime='window.SOULLY_DESKTOP_MODE=true;window.SOULLY_OFFLINE_SEED='+JSON.stringify(seed)+';\n'+fs.readFileSync('scripts/desktop-runtime.js','utf8');
fs.writeFileSync(path.join(output,'desktop-runtime.js'),runtime);
for(const file of ['index.html','admin.html','brand.html']){const target=path.join(output,file);let html=fs.readFileSync(target,'utf8');html=html.replace('<head>','<head><script src="desktop-runtime.js"></script>');html=html.replace('<body','<body');html=html.replace(/(<body[^>]*>)/,'$1<div class="desktop-preview-banner">نسخة سطح المكتب للمعاينة فقط — لا تُرسل طلبات إلى المتجر. <a href="https://soully-flowers-gifts.leancivet16.chatgpt.site" target="_blank" rel="noopener noreferrer">افتح الموقع المنشور</a></div>');html=html.replace('</head>','<style>.desktop-preview-banner{font:14px/1.9 Tahoma,Arial,sans-serif;text-align:center;direction:rtl;background:#fff2cc;color:#4e583f;padding:10px 16px;border-bottom:1px solid #cbbb8a;position:relative;z-index:5}.desktop-preview-banner a{color:#405e32;text-decoration:underline;margin-inline-start:12px}</style></head>');fs.writeFileSync(target,html);}
const app=path.join(output,'app.js');fs.writeFileSync(app,fs.readFileSync(app,'utf8').replaceAll('soully-store-v1','soully-desktop-cart-v1'));
const checkout=path.join(output,'checkout.js');fs.writeFileSync(checkout,fs.readFileSync(checkout,'utf8').replaceAll('في لوحة إدارة المتجر','في لوحة المعاينة على هذا الجهاز').replaceAll('سيُحفظ طلب تجريبي في اللوحة','سيُحفظ طلب تجريبي على هذا الجهاز').replaceAll('التجربة وصلت إلى اللوحة.','حُفظت المعاينة على هذا الجهاز.'));
fs.copyFileSync('scripts/desktop-server.mjs',path.join(output,'desktop-server.mjs'));
const quotedNode=process.execPath.replaceAll("'","''");
fs.writeFileSync(path.join(output,'Open Soully.cmd'),'@echo off\r\nset "SOULLY_PREVIEW_DIR=%~dp0"\r\npowershell.exe -NoProfile -Command "Start-Process -FilePath \''+quotedNode+'\' -ArgumentList \'desktop-server.mjs\' -WorkingDirectory $env:SOULLY_PREVIEW_DIR -WindowStyle Hidden"\r\n');
fs.writeFileSync(path.join(output,'اقرأني.txt'),'soully — نسخة سطح المكتب\r\n\r\nافتح Open Soully.cmd لتشغيل المعاينة المحلية وفتح المتجر في المتصفح.\r\nيمكن فتح index.html مباشرةً لعرض الثيم بسرعة.\r\nفي وضع التشغيل المحلي، افتح admin.html من رابط لوحة الإدارة لتجربة الطلبات والمنتجات على الجهاز نفسه.\r\nطلبات هذه النسخة تجريبية وتُحفظ محليًا فقط، ولا تُرسل إلى المتجر.\r\nرابط الموقع المنشور: https://soully-flowers-gifts.leancivet16.chatgpt.site\r\nالمصدر الكامل موجود في source.zip. تشغيل الخادم الفعلي يحتاج بيئة Node.js وقاعدة D1 وإعدادات استضافة Sites.\r\n\r\nرسوم التوصيل المعتمدة: 2.000 د.ك. واتساب المتجر: +965 60615429.\r\n');
console.log(JSON.stringify({output,preview:path.join(output,'index.html')}));
