import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";
import { STOREFRONT_POLICY, storefrontResponse } from "../lib/storefront-response";
import homeDocument from '../public/index.html?raw';
import shopDocument from '../public/shop.html?raw';
import ordersDocument from '../public/orders.html?raw';
const documents:Record<string,string>={'/index.html':homeDocument,'/shop.html':shopDocument,'/orders.html':ordersDocument};

const worker = {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    const pathname = new URL(request.url).pathname;
    let response:Response;
    if(Object.hasOwn(documents,pathname)){
      response=['GET','HEAD'].includes(request.method)
        ? storefrontResponse(request.method==='HEAD'?'':documents[pathname],pathname==='/orders.html')
        : new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
    }else{
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    response = await runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
    }
    if (response.status === 101) return response;
    const headers = new Headers(response.headers);
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('X-Frame-Options', 'DENY');
    headers.set('Referrer-Policy', 'no-referrer');
    headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    if (['/', '/index.html', '/shop.html', '/orders.html'].includes(pathname)) headers.set('Content-Security-Policy', STOREFRONT_POLICY);
    else if (!headers.has('Content-Security-Policy')) headers.set('Content-Security-Policy', "object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    if (pathname === '/orders.html') headers.set('X-Robots-Tag', 'noindex, nofollow');
    if (new URL(request.url).protocol === 'https:') headers.set('Strict-Transport-Security', 'max-age=31536000');
    headers.delete('X-Powered-By');
    return new Response(response.body, {status: response.status, statusText: response.statusText, headers});
  },
};

export default worker;
