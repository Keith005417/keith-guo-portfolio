export async function onRequest(context) {
  const origin=context.env.API_ORIGIN; if(!origin) return new Response("Media service unavailable",{status:503});
  const url=new URL(context.request.url); const target=new URL(url.pathname+url.search,origin); return fetch(new Request(target,context.request));
}
