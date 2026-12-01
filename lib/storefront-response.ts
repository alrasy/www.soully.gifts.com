export const STOREFRONT_POLICY="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self'; connect-src 'self'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

// Serve the three documents through the Worker: the hosting asset gateway does
// not apply _headers, while Worker response headers are preserved.
export function storefrontResponse(html:string,privatePage=false){
  return new Response(html,{headers:{
    'Content-Type':'text/html; charset=utf-8',
    'Cache-Control':'public, max-age=0, must-revalidate',
    'Content-Security-Policy':STOREFRONT_POLICY,
    'X-Frame-Options':'DENY',
    'X-Content-Type-Options':'nosniff',
    'Referrer-Policy':'no-referrer',
    ...(privatePage?{'X-Robots-Tag':'noindex, nofollow'}:{}),
  }});
}
