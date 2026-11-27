export async function onRequest(context) {
  const origin = context.env.API_ORIGIN;
  if (!origin) return new Response(JSON.stringify({error:"API_ORIGIN is not configured"}), {status:503,headers:{"content-type":"application/json"}});
  const url = new URL(context.request.url);
  const target = new URL(url.pathname + url.search, origin);
  const headers = new Headers(context.request.headers); headers.delete("host");
  return fetch(new Request(target, context.request));
}
