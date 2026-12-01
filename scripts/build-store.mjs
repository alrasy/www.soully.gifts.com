import {spawnSync} from 'node:child_process';
import {rm} from 'node:fs/promises';
import {resolve} from 'node:path';
const build=spawnSync(process.execPath,['scripts/run-framework.mjs','build'],{stdio:'inherit'});
if(build.error)throw build.error;
if(build.status!==0)process.exit(build.status??1);
// These documents have matching Worker routes. Omitting their static copies
// ensures the hosting asset gateway cannot bypass their security headers.
for(const page of ['index.html','shop.html','orders.html'])await rm(resolve('dist/client',page),{force:true});
console.log('Storefront documents will be served by their protected Worker routes.');
