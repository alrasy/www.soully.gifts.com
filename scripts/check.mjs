import {spawnSync} from 'node:child_process';
const commands=[
  ['scripts/render-storefront.mjs','--check'],
  ['scripts/verify-site.mjs'],
  ['node_modules/typescript/bin/tsc','--noEmit'],
  ['--experimental-strip-types','--test','tests/commerce.test.mjs','tests/desktop-preview.test.mjs','tests/request-security.test.mjs'],
];
for(const args of commands){
  const result=spawnSync(process.execPath,args,{stdio:'inherit'});
  if(result.error)throw result.error;
  if(result.status!==0)process.exit(result.status??1);
}
