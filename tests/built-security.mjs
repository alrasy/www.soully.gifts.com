import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:net';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
const port=await new Promise((accept,reject)=>{const probe=createServer();probe.on('error',reject);probe.listen(0,'127.0.0.1',()=>{const port=probe.address().port;probe.close(()=>accept(port));});});
const origin='http://127.0.0.1:'+port;
const state=resolve('.sites-runtime','built-security',randomUUID());await mkdir(state,{recursive:true});
const server=spawn(process.execPath,['--import','./scripts/sites-env.mjs','node_modules/wrangler/bin/wrangler.js','dev','--config','dist/server/wrangler.json','--local','--persist-to',state,'--ip','127.0.0.1','--port',String(port),'--inspector-port','0'],{stdio:['ignore','pipe','pipe'],windowsHide:true,env:{...process.env,CI:'true',WRANGLER_SEND_METRICS:'false',CLOUDFLARE_CF_FETCH_ENABLED:'false'}});
let output='',failed;server.on('error',error=>failed=error);
const capture=chunk=>{output=(output+chunk).slice(-6000);};server.stdout.on('data',capture);server.stderr.on('data',capture);
try{
  let ready=false;const deadline=Date.now()+90000;
  while(Date.now()<deadline){
    if(failed)throw failed;if(server.exitCode!==null)throw Error('Built Worker exited.\n'+output);
    try{const response=await fetch(origin+'/index.html',{signal:AbortSignal.timeout(2000)});ready=response.ok;await response.body?.cancel();if(ready)break;}catch{}
    await delay(500);
  }
  assert.ok(ready,'Built Worker did not start.\n'+output);
  for(const page of ['index.html','shop.html','orders.html']){
    const response=await fetch(origin+'/'+page);assert.equal(response.status,200,page);
    const content=await response.text();
    const diagnostic=JSON.stringify({page,url:response.url,policy:response.headers.get('content-security-policy'),preview:content.slice(0,120)});
    assert.equal(response.headers.get('x-frame-options'),'DENY');
    assert.equal(response.headers.get('referrer-policy'),'no-referrer');
    assert.equal(response.headers.get('x-content-type-options'),'nosniff');
    assert.match(response.headers.get('content-security-policy'),/frame-ancestors 'none'/);
    assert.match(response.headers.get('content-security-policy'),/script-src 'self'/,diagnostic);
    assert.equal(content,await readFile('public/'+page,'utf8'),'The page HTML must be preserved: '+diagnostic);
    const head=await fetch(origin+'/'+page,{method:'HEAD'});assert.equal(head.status,200,page+' HEAD');
    assert.equal(head.headers.get('x-frame-options'),'DENY');
    assert.match(head.headers.get('content-security-policy'),/script-src 'self'/);
    assert.equal(await head.text(),'');
  }
  const denied=await fetch(origin+'/api/store/admin/overview');assert.equal(denied.status,403);await denied.body?.cancel();
  const film=await fetch(origin+'/assets/soully-cinema.mp4',{headers:{Range:'bytes=0-31'}});assert.ok([200,206].includes(film.status));await film.body?.cancel();
  console.log('Built Worker passed: three unchanged documents, enforced CSP/frame/referrer headers, protected administration and homepage film.');
}finally{if(server.exitCode===null)server.kill('SIGTERM');}
