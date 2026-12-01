import test from 'node:test';
import assert from 'node:assert/strict';
import {readJSONPayload,orderReference} from '../lib/request-security.ts';
const origin='https://soully.example';
const request=(body,headers={})=>new Request(origin+'/api/store/track',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:typeof body==='string'?body:JSON.stringify(body)});
test('JSON input rejects foreign and sibling origins, misleading media types and invalid root values',async()=>{
  await assert.rejects(readJSONPayload(request({}, {Origin:'https://other.example'})),{status:403});
  await assert.rejects(readJSONPayload(request({}, {'Sec-Fetch-Site':'cross-site'})),{status:403});
  await assert.rejects(readJSONPayload(request({}, {'Sec-Fetch-Site':'same-site'})),{status:403});
  await assert.rejects(readJSONPayload(request({}, {'Content-Type':'text/plain; application/json'})),{status:400});
  for(const body of ['null','[]','42','"text"','{'])await assert.rejects(readJSONPayload(request(body)),{status:400});
  assert.deepEqual(await readJSONPayload(request({reference:'SLY'}, {Origin:origin,'Sec-Fetch-Site':'same-origin','Content-Type':'application/json; charset=utf-8'})),{reference:'SLY'});
});
test('JSON input bounds bytes even when content length is absent',async()=>{
  await assert.rejects(readJSONPayload(request({notes:'x'.repeat(32768)})),{status:400});
  const malformed=new Request(origin+'/api/store/track',{method:'POST',headers:{'Content-Type':'application/json'},body:new Uint8Array([123,34,120,34,58,34,255,34,125])});
  await assert.rejects(readJSONPayload(malformed),{status:400});
});
test('chunked JSON enforces the total byte boundary across reads',async()=>{
  const chunked=length=>{
    const bytes=new TextEncoder().encode('{"x":"'+'x'.repeat(length-8)+'"}');let cancelled=false;
    const stream=new ReadableStream({start(controller){controller.enqueue(bytes.slice(0,16000));controller.enqueue(bytes.slice(16000));controller.close();},cancel(){cancelled=true;}});
    return {request:new Request(origin+'/api/store/track',{method:'POST',headers:{'Content-Type':'application/json'},body:stream,duplex:'half'}),cancelled:()=>cancelled};
  };
  assert.equal((await readJSONPayload(chunked(32768).request)).x.length,32760);
  await assert.rejects(readJSONPayload(chunked(32769).request),{status:400});
});
test('references preserve the UUID randomness and use Kuwait calendar dates',()=>{
  const id='6c230a47-3917-499b-aabc-1234567890ab';
  assert.equal(orderReference(id,new Date('2026-12-01T22:00:00Z')),'SLY-20261202-6C230A473917499BAABC1234567890AB');
});
