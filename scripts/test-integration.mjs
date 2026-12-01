import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createServer} from 'node:net';
import {randomUUID} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
const root=process.cwd();
const runRoot=resolve(root,'.sites-runtime','integration-runs',randomUUID());
const statePath=resolve(runRoot,'state');
await mkdir(runRoot,{recursive:true});
const config=resolve(runRoot,'wrangler.json');
await writeFile(config,JSON.stringify({
  name:'soully-local-tests',compatibility_date:'2026-05-15',
  d1_databases:[{binding:'DB',database_name:'site-creator-d1',database_id:'00000000-0000-4000-8000-000000000000',migrations_dir:resolve(root,'drizzle')}],
}));
const port=await new Promise((accept,reject)=>{const probe=createServer();probe.on('error',reject);probe.listen(0,'127.0.0.1',()=>{const port=probe.address().port;probe.close(()=>accept(port));});});
const origin=`http://127.0.0.1:${port}`;
const env={...process.env,CI:'true',WRANGLER_SEND_METRICS:'false',CLOUDFLARE_CF_FETCH_ENABLED:'false',SOULLY_TEST_STATE_DIR:statePath,SOULLY_DEV_PORT:String(port),SOULLY_TEST_ORIGIN:origin};
async function command(args){
  await new Promise((accept,reject)=>{const child=spawn(process.execPath,args,{cwd:root,env,stdio:['ignore','inherit','inherit'],windowsHide:true});child.once('error',reject);child.once('exit',(code,signal)=>code===0?accept():reject(Error('Integration command failed: '+(signal||code))));});
}
await command(['--import','./scripts/sites-env.mjs','node_modules/wrangler/bin/wrangler.js','d1','migrations','apply','site-creator-d1','--local','--config',config,'--persist-to',statePath]);
let output='';
const server=spawn(process.execPath,['scripts/run-framework.mjs','dev','--host','127.0.0.1'],{cwd:root,env,stdio:['ignore','pipe','pipe'],windowsHide:true});
const capture=chunk=>{output=(output+chunk).slice(-8000);};
server.stdout.on('data',capture);server.stderr.on('data',capture);
let startError;server.on('error',error=>{startError=error;});
try{
  let ready=false;
  const startupDeadline=Date.now()+180000;let nextUpdate=Date.now()+30000;
  while(Date.now()<startupDeadline){
    if(startError)throw startError;
    if(server.exitCode!==null)throw Error('Local test server exited.\n'+output);
    try{const response=await fetch(origin+'/api/store/catalog',{signal:AbortSignal.timeout(1500)});if(response.ok){ready=true;break;}}catch{}
    await delay(500);
    if(Date.now()>=nextUpdate){console.log('Local integration server is warming its dependency cache.');nextUpdate=Date.now()+30000;}
  }
  if(!ready)throw Error('Local test server did not become ready.\n'+output);
  await command(['tests/order-flow.mjs']);
  console.log('Integration passed using an isolated local D1 database; no hosted orders were created.');
}finally{
  if(server.exitCode===null)server.kill('SIGTERM');
}
