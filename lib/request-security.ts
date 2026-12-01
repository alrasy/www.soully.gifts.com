import {InputError} from './commerce.ts';

export const API_SECURITY_HEADERS={
  'Cache-Control':'private, no-store',
  'X-Content-Type-Options':'nosniff',
  'X-Frame-Options':'DENY',
  'Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  'X-Robots-Tag':'noindex, nofollow',
};

// Validate browser provenance before reading input or touching customer records.
export async function readJSONPayload(request:Request):Promise<Record<string,any>>{
  const origin=request.headers.get('origin');
  const site=request.headers.get('sec-fetch-site');
  if((origin&&origin!==new URL(request.url).origin)||(site&&!['same-origin','none'].includes(site))){
    const error=new InputError('هذا الطلب غير مسموح من موقع آخر');error.status=403;throw error;
  }
  const mediaType=request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if(mediaType!=='application/json')throw new InputError('صيغة الطلب غير صالحة');
  const reader=request.body?.getReader();if(!reader)throw new InputError('الطلب فارغ');
  const chunks:Uint8Array[]=[];let size=0;
  try{
    while(true){
      const {value,done}=await reader.read();if(done)break;
      size+=value.byteLength;if(size>32768){await reader.cancel();throw new InputError('حجم الطلب أكبر من المتاح');}
      chunks.push(value);
    }
  }finally{reader.releaseLock();}
  const bytes=new Uint8Array(size);let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  let data:unknown;
  try{data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw new InputError('تعذر قراءة الطلب');}
  if(!data||typeof data!=='object'||Array.isArray(data))throw new InputError('صيغة الطلب غير صالحة');
  return data as Record<string,any>;
}

export function orderReference(id:string,date=new Date()){
  const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuwait',year:'numeric',month:'2-digit',day:'2-digit'}).format(date).replaceAll('-','');
  return 'SLY-'+day+'-'+id.replaceAll('-','').toUpperCase();
}
