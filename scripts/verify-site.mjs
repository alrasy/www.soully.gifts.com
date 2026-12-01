import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {spawnSync} from 'node:child_process';
const publicRoot=resolve('public');
const pages=['index.html','shop.html','orders.html'];
const assets=new Set();
for(const page of pages){
  const html=await readFile(resolve(publicRoot,page),'utf8');
  assert.match(html,/<html lang="ar" dir="rtl">/,'Arabic page direction is missing: '+page);
  assert.match(html,/<meta name="referrer" content="no-referrer">/);
  assert.match(html,/<meta http-equiv="Content-Security-Policy" content="[^"]*script-src 'self'/);
  assert.doesNotMatch(html,/<script(?![^>]*\bsrc=)[^>]*>/i,'Storefront scripts must stay external under CSP.');
  for(const match of html.matchAll(/(?:src|href)="(\/[^"]+)"/g)){
    const url=new URL(match[1],'https://soully.local');
    if(url.pathname.startsWith('/signin-'))continue;
    assets.add(url.pathname);
  }
}
const home=await readFile(resolve(publicRoot,'index.html'),'utf8');
assert.match(home,/<video[^>]*id="hero-video"/,'The homepage must retain its film.');
assert.match(home,/soully-cinema\.mp4/);
assert.match(home,/soully-cinema\.webp/);
const css=await readFile(resolve(publicRoot,'boutique.css'),'utf8');
for(const match of css.matchAll(/url\(['"]?(\/[^)'"\s]+)['"]?\)/g))assets.add(match[1]);
for(const asset of assets){
  const file=resolve(publicRoot,'.'+decodeURIComponent(asset));
  assert.ok(file.startsWith(publicRoot+sep),'Asset escapes the public directory.');
  await access(file);
}
for(const file of ['boutique.js','checkout.js','orders.js']){
  const result=spawnSync(process.execPath,['--check',resolve(publicRoot,file)],{stdio:'inherit'});
  assert.equal(result.status,0,'Invalid browser JavaScript: '+file);
}
console.log(`Verified ${pages.length} Arabic pages, the homepage film, ${assets.size} asset references and browser scripts.`);
